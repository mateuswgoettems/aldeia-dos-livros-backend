import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { gqlRequest } from './helpers/graphql.helper';
import {
  cleanDatabase,
  prismaTest,
  seedOperator,
} from './helpers/prisma-test.helper';

describe('Public catalog (e2e)', () => {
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

    const pubType = await prismaTest.publicationType.create({
      data: { description: 'Livro' },
    });
    const publication = await prismaTest.publication.create({
      data: {
        title: 'Dom Casmurro',
        publicationYear: 1899,
        publicationTypeId: pubType.id,
      },
    });
    await prismaTest.copy.create({
      data: { publicationId: publication.id, code: 'CAT01' },
    });
  });

  afterAll(async () => {
    await cleanDatabase();
    await prismaTest.$disconnect();
    await app.close();
  });

  it('lists publications without any token', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { publications { items { id title } total } }`,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.publications.total).toBe(1);
    expect(res.body.data.publications.items[0].title).toBe('Dom Casmurro');
  });

  it('lists the copies of a publication without any token', async () => {
    const publicationId = (await prismaTest.publication.findFirst())!.id;

    const res = await gqlRequest(
      app.getHttpServer(),
      `query { copies(filter: { publicationId: ${publicationId} }) { id code status } }`,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.copies).toHaveLength(1);
  });

  it('searches authors by name instead of listing them all', async () => {
    await prismaTest.author.createMany({
      data: [
        { name: 'Machado de Assis' },
        { name: 'Clarice Lispector' },
        { name: 'Lima Barreto' },
      ],
    });
    await seedOperator({
      email: 'op@catalog-e2e.com',
      password: 'SecurePass1!',
    });
    const token = (
      await gqlRequest(
        app.getHttpServer(),
        `mutation {
          login(input: { email: "op@catalog-e2e.com", password: "SecurePass1!" }) {
            accessToken
          }
        }`,
      )
    ).body.data.login.accessToken;

    const search = await gqlRequest(
      app.getHttpServer(),
      `query { authors(filter: { name: "lima" }) { name } }`,
      undefined,
      token,
    );

    expect(search.body.errors).toBeUndefined();
    expect(search.body.data.authors).toEqual([{ name: 'Lima Barreto' }]);

    const firstPage = await gqlRequest(
      app.getHttpServer(),
      `query { authors(pagination: { page: 1, limit: 2 }) { name } }`,
      undefined,
      token,
    );

    expect(firstPage.body.data.authors).toHaveLength(2);
  });

  it('refuses to list every copy in the library', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `query { copies { id } }`,
    );

    expect(res.body.errors[0].message).toMatch(/requires filter.publicationId/);
    expect(res.body.errors[0].extensions.code).toBe('BAD_REQUEST');
  });

  it('still rejects catalog mutations without an operator token', async () => {
    const res = await gqlRequest(
      app.getHttpServer(),
      `mutation {
        createPublication(input: { title: "X", publicationYear: 2020, publicationTypeId: 1, authors: [{ authorId: 1 }] }) {
          id
        }
      }`,
    );

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toMatch(/Unauthorized/i);
  });
});
