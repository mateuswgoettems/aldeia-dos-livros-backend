import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { gqlRequest } from './helpers/graphql.helper';
import {
  cleanDatabase,
  seedUser,
  prismaTest,
} from './helpers/prisma-test.helper';

describe('Library stats (e2e)', () => {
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

  it('returns aggregate counts without any token', async () => {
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
    await prismaTest.copy.createMany({
      data: [
        { publicationId: publication.id, code: 'ST01' },
        { publicationId: publication.id, code: 'ST02' },
      ],
    });
    await seedUser({ email: 'active@stats.dev' });

    const res = await gqlRequest(
      app.getHttpServer(),
      `query { libraryStats { publications copies availableCopies activeReaders } }`,
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.libraryStats).toEqual({
      publications: 1,
      copies: 2,
      availableCopies: 2,
      activeReaders: 1,
    });
  });

  it('does not count revoked readers', async () => {
    await seedUser({ email: 'revoked@stats.dev', active: false });

    const res = await gqlRequest(
      app.getHttpServer(),
      `query { libraryStats { activeReaders } }`,
    );

    expect(res.body.data.libraryStats.activeReaders).toBe(0);
  });
});
