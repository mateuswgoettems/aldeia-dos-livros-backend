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

describe('Publication removal (e2e)', () => {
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
    await seedOperator({ email: 'op@pubrm-e2e.com', password: 'SecurePass1!' });
    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@pubrm-e2e.com", password: "SecurePass1!" }) {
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

  async function fixture(status: CopyStatus) {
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
      data: { publicationId: pub.id, code: 'RM01', status },
    });
    return { pub, copy };
  }

  const remove = (id: number) =>
    gqlRequest(
      app.getHttpServer(),
      `mutation { removePublication(id: ${id}) }`,
      undefined,
      operatorToken,
    );

  it('soft-deletes the copies: not lendable and not counted', async () => {
    const { pub, copy } = await fixture(CopyStatus.AVAILABLE);
    const user = await seedUser();
    const operator = await prismaTest.operator.findFirst();

    const res = await remove(pub.id);
    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.removePublication).toBe(true);

    const loanRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          copyId: ${copy.id}
          userId: ${user.id}
          operatorId: ${operator!.id}
          expectedReturnDate: "2030-12-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );
    expect(loanRes.body.errors[0].message).toMatch(/not found/i);

    const stats = await gqlRequest(
      app.getHttpServer(),
      `query { libraryStats { copies availableCopies } }`,
    );
    expect(stats.body.data.libraryStats).toEqual({
      copies: 0,
      availableCopies: 0,
    });
  });

  it('refuses removal while a copy is on loan', async () => {
    const { pub, copy } = await fixture(CopyStatus.BORROWED);

    const res = await remove(pub.id);
    expect(res.body.errors[0].message).toMatch(/on loan/i);

    const p = await prismaTest.publication.findUnique({
      where: { id: pub.id },
    });
    const c = await prismaTest.copy.findUnique({ where: { id: copy.id } });
    expect(p!.deletedAt).toBeNull();
    expect(c!.deletedAt).toBeNull();
  });
});
