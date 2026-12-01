import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { gqlRequest } from './helpers/graphql.helper';
import {
  cleanDatabase,
  seedOperator,
  seedUser,
  prismaTest,
} from './helpers/prisma-test.helper';

describe('Auth (e2e)', () => {
  let app: INestApplication;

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
  });

  afterAll(async () => {
    await cleanDatabase();
    await prismaTest.$disconnect();
    await app.close();
  });

  it('should login as operator and return tokens', async () => {
    await seedOperator({ email: 'op@e2e.com', password: 'SecurePass1!' });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@e2e.com", password: "SecurePass1!" }) {
          accessToken
          refreshToken
          entityType
          role
        }
      }`,
    );

    expect(res.status).toBe(200);
    expect(res.body.data.login.accessToken).toBeDefined();
    expect(res.body.data.login.entityType).toBe('operator');
    expect(res.body.data.login.role).toBe('OPERATOR');
  });

  it('should reject login with wrong password', async () => {
    await seedOperator({ email: 'op@e2e.com', password: 'SecurePass1!' });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@e2e.com", password: "WrongPassword1!" }) {
          accessToken
        }
      }`,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Invalid credentials/);
  });

  it('locks login for an email after too many attempts, even with the right password', async () => {
    // The counter lives in Redis, which cleanDatabase() does not reset, so a
    // per-run email keeps reruns inside the lockout window independent.
    const email = `locked-${Date.now()}@e2e.com`;
    await seedOperator({ email, password: 'SecurePass1!' });
    const attemptLogin = (password: string) =>
      gqlRequest(
        app.getHttpServer(),
        `mutation {
          login(input: { email: "${email}", password: "${password}" }) {
            accessToken
          }
        }`,
      );

    for (let attempt = 1; attempt <= 5; attempt++) {
      const res = await attemptLogin('WrongPassword1!');
      expect(res.body.errors[0].message).toMatch(/Invalid credentials/);
    }

    const res = await attemptLogin('SecurePass1!');

    expect(res.body.data).toBeNull();
    expect(res.body.errors[0].extensions.code).toBe('TOO_MANY_REQUESTS');
  });

  it('revokes the tokens issued before the account changed its own password', async () => {
    await seedUser({ email: 'rotate@e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "rotate@e2e.com", password: "SecurePass1!" }) {
          accessToken
          refreshToken
        }
      }`,
    );
    const { accessToken, refreshToken } = loginRes.body.data.login;

    await gqlRequest(
      app.getHttpServer(),
      `mutation {
        changePassword(input: {
          currentPassword: "SecurePass1!"
          newPassword: "NewSecure2@"
        }) {
          accessToken
        }
      }`,
      undefined,
      accessToken,
    );

    const meRes = await gqlRequest(
      app.getHttpServer(),
      `query { me { id } }`,
      undefined,
      accessToken,
    );
    expect(meRes.body.errors[0].message).toMatch(/Unauthorized/i);

    const refreshRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        refreshToken(token: "${refreshToken}") { accessToken }
      }`,
    );
    expect(refreshRes.body.errors[0].message).toMatch(
      /Invalid or expired refresh token/i,
    );
  });

  it("revokes a user's tokens when an operator resets their password", async () => {
    const user = await seedUser({
      email: 'reset@e2e.com',
      password: 'SecurePass1!',
    });
    await seedOperator({ email: 'op-reset@e2e.com', password: 'SecurePass1!' });

    const userToken = (
      await gqlRequest(
        app.getHttpServer(),
        `mutation {
          login(input: { email: "reset@e2e.com", password: "SecurePass1!" }) {
            accessToken
          }
        }`,
      )
    ).body.data.login.accessToken;
    const operatorToken = (
      await gqlRequest(
        app.getHttpServer(),
        `mutation {
          login(input: { email: "op-reset@e2e.com", password: "SecurePass1!" }) {
            accessToken
          }
        }`,
      )
    ).body.data.login.accessToken;

    const resetRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        updateUser(id: ${user.id}, input: { password: "Reset@1234" }) { id }
      }`,
      undefined,
      operatorToken,
    );
    expect(resetRes.body.errors).toBeUndefined();

    const meRes = await gqlRequest(
      app.getHttpServer(),
      `query { me { id } }`,
      undefined,
      userToken,
    );
    expect(meRes.body.errors[0].message).toMatch(/Unauthorized/i);
  });

  it('logs out one session and leaves the other devices signed in', async () => {
    await seedUser({ email: 'logout@e2e.com', password: 'SecurePass1!' });
    const signIn = async () =>
      (
        await gqlRequest(
          app.getHttpServer(),
          `mutation {
            login(input: { email: "logout@e2e.com", password: "SecurePass1!" }) {
              accessToken
              refreshToken
            }
          }`,
        )
      ).body.data.login;

    const phone = await signIn();
    const laptop = await signIn();

    const logoutRes = await gqlRequest(
      app.getHttpServer(),
      `mutation { logout }`,
      undefined,
      phone.accessToken,
    );
    expect(logoutRes.body.data.logout).toBe(true);

    const phoneMe = await gqlRequest(
      app.getHttpServer(),
      `query { me { id } }`,
      undefined,
      phone.accessToken,
    );
    expect(phoneMe.body.errors[0].message).toMatch(/Unauthorized/i);

    const phoneRefresh = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        refreshToken(token: "${phone.refreshToken}") { accessToken }
      }`,
    );
    expect(phoneRefresh.body.errors).toBeDefined();

    const laptopMe = await gqlRequest(
      app.getHttpServer(),
      `query { me { id } }`,
      undefined,
      laptop.accessToken,
    );
    expect(laptopMe.body.errors).toBeUndefined();
    expect(laptopMe.body.data.me.id).toBeDefined();
  });

  it('should reject access to protected query without token', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { users { items { id } } }`,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Unauthorized/i);
  });

  it('should change password successfully', async () => {
    await seedOperator({ email: 'op@e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@e2e.com", password: "SecurePass1!" }) {
          accessToken
        }
      }`,
    );
    const token = loginRes.body.data.login.accessToken;

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        changePassword(input: {
          currentPassword: "SecurePass1!"
          newPassword: "NewSecure2@"
        }) {
          accessToken
          refreshToken
          entityType
          mustChangePassword
        }
      }`,
      undefined,
      token,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.changePassword.accessToken).toBeDefined();
    expect(res.body.data.changePassword.entityType).toBe('operator');
    expect(res.body.data.changePassword.mustChangePassword).toBe(false);
  });

  it('forces provisional users to change password and clears the flag', async () => {
    await seedUser({
      email: 'prov@e2e.com',
      password: 'SecurePass1!',
      mustChangePassword: true,
    });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "prov@e2e.com", password: "SecurePass1!" }) {
          accessToken
          mustChangePassword
        }
      }`,
    );

    expect(loginRes.body.data.login.mustChangePassword).toBe(true);

    const changeRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        changePassword(input: {
          currentPassword: "SecurePass1!"
          newPassword: "NewSecure2@"
        }) {
          mustChangePassword
        }
      }`,
      undefined,
      loginRes.body.data.login.accessToken,
    );

    expect(changeRes.body.errors).toBeUndefined();
    expect(changeRes.body.data.changePassword.mustChangePassword).toBe(false);

    const secondLogin = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "prov@e2e.com", password: "NewSecure2@" }) {
          mustChangePassword
        }
      }`,
    );

    expect(secondLogin.body.data.login.mustChangePassword).toBe(false);
  });

  it('should reject changePassword with wrong current password', async () => {
    await seedUser({ email: 'u@e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "u@e2e.com", password: "SecurePass1!" }) {
          accessToken
        }
      }`,
    );
    const token = loginRes.body.data.login.accessToken;

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        changePassword(input: {
          currentPassword: "WrongPass1!"
          newPassword: "NewSecure2@"
        }) {
          accessToken
        }
      }`,
      undefined,
      token,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Invalid current password/i);
    // Not UNAUTHENTICATED: the session is valid, only the typed password is
    // wrong, and the UI shows a different message for each.
    expect(res.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('should reject changePassword without a token', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        changePassword(input: {
          currentPassword: "SecurePass1!"
          newPassword: "NewSecure2@"
        }) {
          accessToken
        }
      }`,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Unauthorized/i);
  });

  it('signs up a new user with a generated matricula and logs them in', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        signUp(input: {
          cpf: "222.222.222-22"
          fullName: "Auto Cadastro"
          username: "autocadastro"
          email: "auto@e2e.com"
          password: "Secure@1"
        }) {
          accessToken
          entityType
          role
          mustChangePassword
        }
      }`,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.signUp.entityType).toBe('user');
    expect(res.body.data.signUp.role).toBe('STUDENT');
    expect(res.body.data.signUp.mustChangePassword).toBe(false);

    const meRes = await gqlRequest(
      app.getHttpServer(),
      `query { me { matricula active role } }`,
      undefined,
      res.body.data.signUp.accessToken,
    );

    expect(meRes.body.data.me.matricula).toMatch(/^A[0-9A-Z]+$/);
    expect(meRes.body.data.me.active).toBe(true);
    expect(meRes.body.data.me.role).toBe('STUDENT');
  });

  it('rejects signUp with an already used email', async () => {
    await seedUser({ email: 'taken@e2e.com' });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        signUp(input: {
          cpf: "333.333.333-33"
          fullName: "Duplicado"
          username: "duplicado"
          email: "taken@e2e.com"
          password: "Secure@1"
        }) {
          accessToken
        }
      }`,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/already in use/i);
  });

  it('rejects signUp with an operator email and keeps the operator login working', async () => {
    await seedOperator({ email: 'op@e2e.com', password: 'SecurePass1!' });

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        signUp(input: {
          cpf: "444.444.444-44"
          fullName: "Intruso"
          username: "intruso"
          email: "op@e2e.com"
          password: "Other@1234"
        }) {
          accessToken
        }
      }`,
    );
    expect(res.body.errors?.[0].message).toMatch(/already in use/i);

    const login = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@e2e.com", password: "SecurePass1!" }) {
          entityType
        }
      }`,
    );
    expect(login.body.errors).toBeUndefined();
    expect(login.body.data.login.entityType).toBe('operator');
  });

  it('should refresh tokens with a valid refresh token', async () => {
    await seedOperator({ email: 'op@e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op@e2e.com", password: "SecurePass1!" }) {
          refreshToken
        }
      }`,
    );

    const refreshToken = loginRes.body.data.login.refreshToken;

    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        refreshToken(token: "${refreshToken}") {
          accessToken
        }
      }`,
    );

    expect(res.status).toBe(200);
    expect(res.body.data.refreshToken.accessToken).toBeDefined();
  });

  it('should not accept a refresh token as a Bearer access token', async () => {
    await seedOperator({ email: 'op2@e2e.com', password: 'SecurePass1!' });

    const loginRes = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        login(input: { email: "op2@e2e.com", password: "SecurePass1!" }) {
          refreshToken
        }
      }`,
    );

    const meRes = await gqlRequest(
      app.getHttpServer(),
      `query { me { id } }`,
      undefined,
      loginRes.body.data.login.refreshToken,
    );
    expect(meRes.body.errors[0].message).toMatch(/Unauthorized/i);
  });
});
