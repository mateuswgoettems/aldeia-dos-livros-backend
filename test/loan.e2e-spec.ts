import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { gqlRequest } from './helpers/graphql.helper';
import {
  cleanDatabase,
  seedOperator,
  seedUser,
  prismaTest,
} from './helpers/prisma-test.helper';

describe('Loan & Return (e2e)', () => {
  let app: INestApplication;
  let operatorToken: string;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  beforeEach(async () => {
    await cleanDatabase();

    await seedOperator({ email: 'op@loan-e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@loan-e2e.com", password: "SecurePass1!" }) {
          accessToken
        }
      }`,
    );
    operatorToken = loginRes.body.data.login.accessToken;
  });

  afterAll(async () => {
    await cleanDatabase();
    await prismaTest.$disconnect();
    await app.close();
  });

  async function setupLoanFixture() {
    const user = await seedUser();
    const operator = await prismaTest.operator.findFirst({
      where: { email: 'op@loan-e2e.com' },
    });
    const pubType = await prismaTest.publicationType.create({
      data: { description: 'Book' },
    });
    const pub = await prismaTest.publication.create({
      data: {
        title: 'Clean Code',
        publicationYear: 2008,
        publicationTypeId: pubType.id,
      },
    });
    const copy = await prismaTest.copy.create({
      data: {
        publicationId: pub.id,
        code: 'E2E01',
        status: CopyStatus.AVAILABLE,
      },
    });
    return { user, operator: operator!, copy };
  }

  it('rejects a loan for a revoked user', async () => {
    const { operator, copy } = await setupLoanFixture();
    const revoked = await prismaTest.user.create({
      data: {
        email: 'revoked@loan-e2e.com',
        username: 'revokeduser',
        fullName: 'Revoked User',
        cpf: '999.999.999-99',
        matricula: 'R001',
        active: false,
        passwordHash: 'irrelevant',
        salt: 'irrelevant',
      },
    });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          copyId: ${copy.id}
          userId: ${revoked.id}
          operatorId: ${operator.id}
          expectedReturnDate: "2030-12-31"
        }) {
          id
        }
      }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/revoked/i);
  });

  it('should create a loan and mark copy as BORROWED', async () => {
    const { user, operator, copy } = await setupLoanFixture();

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation CreateLoan($input: CreateLoanInput!) {
        createLoan(input: $input) {
          id
          copyId
          userId
        }
      }`,
      {
        input: {
          operatorId: operator.id,
          copyId: copy.id,
          userId: user.id,
          expectedReturnDate: '2026-01-31',
        },
      },
      operatorToken,
    );

    expect(res.body.data?.createLoan?.id).toBeDefined();
    expect(res.body.data.createLoan.copyId).toBe(copy.id);

    const updatedCopy = await prismaTest.copy.findUnique({
      where: { id: copy.id },
    });
    expect(updatedCopy?.status).toBe(CopyStatus.BORROWED);
  });

  it('records the signed-in operator and ignores the one sent by the client', async () => {
    const { user, operator, copy } = await setupLoanFixture();
    const otherOperator = await seedOperator({
      email: 'other@loan-e2e.com',
      username: 'otheroperator',
    });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation CreateLoan($input: CreateLoanInput!) {
        createLoan(input: $input) { id operatorId }
      }`,
      {
        input: {
          operatorId: otherOperator.id,
          copyId: copy.id,
          userId: user.id,
          expectedReturnDate: '2026-01-31',
        },
      },
      operatorToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.createLoan.operatorId).toBe(operator.id);
  });

  it('lends a copy only once when two requests race for it', async () => {
    const { user, copy } = await setupLoanFixture();
    const lend = () =>
      gqlRequest(
        app.getHttpServer(),
        `mutation CreateLoan($input: CreateLoanInput!) {
          createLoan(input: $input) { id }
        }`,
        {
          input: {
            copyId: copy.id,
            userId: user.id,
            expectedReturnDate: '2026-01-31',
          },
        },
        operatorToken,
      );

    const [first, second] = await Promise.all([lend(), lend()]);

    const created = [first, second].filter((res) => !res.body.errors);
    const rejected = [first, second].filter((res) => res.body.errors);
    expect(created).toHaveLength(1);
    expect(rejected[0].body.errors[0].message).toMatch(/not available/i);
    expect(await prismaTest.loan.count({ where: { copyId: copy.id } })).toBe(1);
  });

  it('should reject loan when copy is not AVAILABLE', async () => {
    const { user, operator, copy } = await setupLoanFixture();
    await prismaTest.copy.update({
      where: { id: copy.id },
      data: { status: CopyStatus.BORROWED },
    });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator.id}
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-01-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/not available/i);
  });

  it('should process a return and mark copy as AVAILABLE again', async () => {
    const { user, operator, copy } = await setupLoanFixture();

    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator.id}
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-01-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    const loanId = loanRes.body.data.createLoan.id;

    const retRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createReturn(input: {
          loanId: ${loanId}
          operatorId: ${operator.id}
        }) { id loanId }
      }`,
      undefined,
      operatorToken,
    );

    expect(retRes.body.data?.createReturn?.loanId).toBe(loanId);

    const updatedCopy = await prismaTest.copy.findUnique({
      where: { id: copy.id },
    });
    expect(updatedCopy?.status).toBe(CopyStatus.AVAILABLE);
  });

  it('should list overdue loans', async () => {
    const { user, operator, copy } = await setupLoanFixture();

    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator!.id}
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2020-01-01"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    const res = await gqlRequest(
      app.getHttpServer(),
      `query { overdueLoans { id isOverdue expectedReturnDate } }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.overdueLoans.length).toBeGreaterThan(0);
    expect(res.body.data.overdueLoans[0].isOverdue).toBe(true);
  });

  it('should filter loans by ACTIVE status', async () => {
    const { user, operator, copy } = await setupLoanFixture();

    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator!.id}
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-12-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    const loanId = loanRes.body.data.createLoan.id;

    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createReturn(input: {
          loanId: ${loanId}
          operatorId: ${operator!.id}
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    const activeRes = await gqlRequest(
      app.getHttpServer(),
      `query {
        loans(filter: { status: ACTIVE }) {
          items { id }
          total
        }
      }`,
      undefined,
      operatorToken,
    );

    expect(activeRes.body.errors).toBeUndefined();
    expect(activeRes.body.data.loans.total).toBe(0);

    const returnedRes = await gqlRequest(
      app.getHttpServer(),
      `query {
        loans(filter: { status: RETURNED }) {
          items { id }
          total
        }
      }`,
      undefined,
      operatorToken,
    );

    expect(returnedRes.body.errors).toBeUndefined();
    expect(returnedRes.body.data.loans.total).toBe(1);
  });

  it('returns a loan once when two requests race, and credits the signed-in operator', async () => {
    const { user, operator, copy } = await setupLoanFixture();
    await seedOperator({
      email: 'other@return-e2e.com',
      username: 'otherreturner',
    });
    const otherOperator = await prismaTest.operator.findFirst({
      where: { email: 'other@return-e2e.com' },
    });

    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-01-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    const loanId = loanRes.body.data.createLoan.id;

    const registerReturn = () =>
      gqlRequest(
        app.getHttpServer(),
        `mutation {
          createReturn(input: {
            loanId: ${loanId}
            operatorId: ${otherOperator!.id}
          }) { id operatorId }
        }`,
        undefined,
        operatorToken,
      );

    const [first, second] = await Promise.all([
      registerReturn(),
      registerReturn(),
    ]);

    const accepted = [first, second].filter((res) => !res.body.errors);
    const rejected = [first, second].filter((res) => res.body.errors);
    expect(accepted).toHaveLength(1);
    expect(rejected[0].body.errors[0].message).toMatch(
      /already been returned/i,
    );
    expect(rejected[0].body.errors[0].extensions.code).toBe('BAD_REQUEST');
    expect(accepted[0].body.data.createReturn.operatorId).toBe(operator.id);
  });

  it('serves returns one page at a time, capped at the usual ceiling', async () => {
    const { user, copy } = await setupLoanFixture();
    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-01-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createReturn(input: { loanId: ${loanRes.body.data.createLoan.id} }) { id }
      }`,
      undefined,
      operatorToken,
    );

    const paged = await gqlRequest(
      app.getHttpServer(),
      `query { returns(pagination: { page: 1, limit: 20 }) { id loanId } }`,
      undefined,
      operatorToken,
    );
    expect(paged.body.errors).toBeUndefined();
    expect(paged.body.data.returns).toHaveLength(1);

    // Asking for nothing gets the first page rather than the whole history.
    const defaulted = await gqlRequest(
      app.getHttpServer(),
      `query { returns { id } }`,
      undefined,
      operatorToken,
    );
    expect(defaulted.body.errors).toBeUndefined();
    expect(defaulted.body.data.returns).toHaveLength(1);

    const tooBig = await gqlRequest(
      app.getHttpServer(),
      `query { returns(pagination: { page: 1, limit: 500 }) { id } }`,
      undefined,
      operatorToken,
    );
    expect(tooBig.body.errors[0].extensions.code).toBe('BAD_REQUEST');
    expect(tooBig.body.errors[0].extensions.originalError.message[0]).toMatch(
      /limit must not be greater than 100/,
    );
  });

  it('should reject duplicate return for the same loan', async () => {
    const { user, operator, copy } = await setupLoanFixture();

    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator.id}
          copyId: ${copy.id}
          userId: ${user.id}
          expectedReturnDate: "2026-01-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    const loanId = loanRes.body.data.createLoan.id;

    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createReturn(input: {
          loanId: ${loanId}
          operatorId: ${operator.id}
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    const duplicateRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createReturn(input: {
          loanId: ${loanId}
          operatorId: ${operator.id}
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    expect(duplicateRes.body.errors).toBeDefined();
    expect(duplicateRes.body.errors[0].message).toMatch(
      /already been returned/i,
    );
  });
});
