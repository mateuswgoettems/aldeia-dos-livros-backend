import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { gqlRequest } from './helpers/graphql.helper';
import {
  cleanDatabase,
  seedOperator,
  prismaTest,
} from './helpers/prisma-test.helper';

describe('User (e2e)', () => {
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
    await seedOperator({ email: 'op@user-e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@user-e2e.com", password: "SecurePass1!" }) {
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

  const createUserMutation = `mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      email
      cpf
      role
      profession
    }
  }`;

  const validInput = {
    cpf: '111.111.111-11',
    matricula: 'U001',
    fullName: 'Ada Lovelace',
    username: 'ada',
    email: 'ada@aldeia.dev',
    password: 'SecurePass1!',
  };

  it('lets an operator create a user with sane defaults', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: validInput },
      operatorToken,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.createUser.id).toBeDefined();
    expect(res.body.data.createUser.email).toBe('ada@aldeia.dev');
    expect(res.body.data.createUser.role).toBe('STUDENT');
    // Optional fields not supplied come back as null over the wire.
    expect(res.body.data.createUser.profession).toBeNull();
  });

  it('persists a bcrypt hash, never the raw password', async () => {
    await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: validInput },
      operatorToken,
    );

    const stored = await prismaTest.user.findUnique({
      where: { email: 'ada@aldeia.dev' },
    });
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toBe('SecurePass1!');
    expect(stored?.passwordHash.startsWith('$2')).toBe(true);
    expect(stored?.salt).toBeTruthy();
  });

  it('does not expose passwordHash or salt on the GraphQL type', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { users { items { id passwordHash } } }`,
      undefined,
      operatorToken,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(
      /Cannot query field "passwordHash"/i,
    );
  });

  it('rejects a duplicate email/cpf/username with a conflict', async () => {
    await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: validInput },
      operatorToken,
    );

    const res = await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: { ...validInput, matricula: 'U002', username: 'ada2' } },
      operatorToken,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/already in use/i);
  });

  it('anonymizes a removed user so CPF, email and username can be reused', async () => {
    const created = await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: validInput },
      operatorToken,
    );
    const id = created.body.data.createUser.id;

    const removed = await gqlRequest(
      app.getHttpServer(),
      `mutation { removeUser(id: ${id}) }`,
      undefined,
      operatorToken,
    );
    expect(removed.body.errors).toBeUndefined();

    const row = await prismaTest.user.findUniqueOrThrow({ where: { id } });
    expect(row.deletedAt).not.toBeNull();
    expect(row.cpf).toBe(`del-${id}`);
    expect(row.email).toBe(`deleted-${id}@anonymized.invalid`);
    expect(row.fullName).toBe('Removed user');

    const again = await gqlRequest(
      app.getHttpServer(),
      createUserMutation,
      { input: { ...validInput, matricula: 'U002' } },
      operatorToken,
    );
    expect(again.body.errors).toBeUndefined();
    expect(again.body.data.createUser.cpf).toBe(validInput.cpf);
  });

  it('refuses to create a user without an operator token', async () => {
    const res = await gqlRequest(app.getHttpServer(), createUserMutation, {
      input: validInput,
    });

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Unauthorized/i);
  });
});
