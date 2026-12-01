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

describe('Me & MyLoans (e2e)', () => {
  let app: INestApplication;
  let userToken: string;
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

    await seedUser({ email: 'user@me-e2e.com', password: 'SecurePass1!' });
    await seedOperator({ email: 'op@me-e2e.com', password: 'SecurePass1!' });

    const userLogin = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "user@me-e2e.com", password: "SecurePass1!" }) {
          accessToken
        }
      }`,
    );
    userToken = userLogin.body.data.login.accessToken;

    const opLogin = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@me-e2e.com", password: "SecurePass1!" }) {
          accessToken
        }
      }`,
    );
    operatorToken = opLogin.body.data.login.accessToken;
  });

  afterAll(async () => {
    await cleanDatabase();
    await prismaTest.$disconnect();
    await app.close();
  });

  it('should return own profile for an authenticated user', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { me { id email role } }`,
      undefined,
      userToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.me.email).toBe('user@me-e2e.com');
    expect(res.body.data.me.role).toBe('STUDENT');
  });

  it('should return null for me when authenticated as operator', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { me { id email } }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.me).toBeNull();
  });

  it('should reject me query without a token', async () => {
    const res = await gqlRequest(app.getHttpServer(), `query { me { id } }`);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Unauthorized/i);
  });

  it('should return own loans for an authenticated user', async () => {
    const user = await prismaTest.user.findUnique({
      where: { email: 'user@me-e2e.com' },
    });
    const operator = await prismaTest.operator.findUnique({
      where: { email: 'op@me-e2e.com' },
    });
    const pubType = await prismaTest.publicationType.create({
      data: { description: 'Book' },
    });
    const pub = await prismaTest.publication.create({
      data: {
        title: 'The Pragmatic Programmer',
        publicationYear: 1999,
        publicationTypeId: pubType.id,
      },
    });
    const copy = await prismaTest.copy.create({
      data: {
        publicationId: pub.id,
        code: 'E2E02',
        status: CopyStatus.AVAILABLE,
      },
    });

    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createLoan(input: {
          operatorId: ${operator!.id}
          copyId: ${copy.id}
          userId: ${user!.id}
          expectedReturnDate: "2026-12-31"
        }) { id }
      }`,
      undefined,
      operatorToken,
    );

    const res = await gqlRequest(
      app.getHttpServer(),
      `query { myLoans { id copyId userId } }`,
      undefined,
      userToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.myLoans).toHaveLength(1);
    expect(res.body.data.myLoans[0].userId).toBe(user!.id);
  });

  it('should return empty array for myLoans when authenticated as operator', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { myLoans { id } }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.myLoans).toHaveLength(0);
  });
});
