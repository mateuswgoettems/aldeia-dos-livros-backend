import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/bcrypt';

/**
 * Fixtures hash at the cheapest cost bcrypt accepts. Production uses 10, and
 * verification reads the cost from the stored hash, so login still works —
 * but seeding a user costs about a millisecond instead of a hundred. Setup
 * hooks seed and sign in on every test, and under load that arithmetic was
 * enough to blow the suite's timeouts.
 */
const TEST_BCRYPT_COST = 4;

export const prismaTest = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL } },
});

export async function cleanDatabase() {
  await prismaTest.$transaction([
    prismaTest.return.deleteMany(),
    prismaTest.loan.deleteMany(),
    prismaTest.copy.deleteMany(),
    prismaTest.authorPublication.deleteMany(),
    prismaTest.publication.deleteMany(),
    prismaTest.publicationType.deleteMany(),
    prismaTest.author.deleteMany(),
    prismaTest.user.deleteMany(),
    prismaTest.operator.deleteMany(),
  ]);
}

export async function seedOperator(
  override?: Partial<{
    email: string;
    username: string;
    fullName: string;
    password: string;
  }>,
) {
  const password = override?.password ?? 'SecurePass1!';
  const passwordHash = await hash(password, TEST_BCRYPT_COST);
  const salt = passwordHash.substring(0, 29);

  return prismaTest.operator.create({
    data: {
      email: override?.email ?? 'operator@test.com',
      username: override?.username ?? 'testoperator',
      fullName: override?.fullName ?? 'Test Operator',
      passwordHash,
      salt,
    },
  });
}

export async function seedUser(
  override?: Partial<{
    email: string;
    password: string;
    mustChangePassword: boolean;
    active: boolean;
  }>,
) {
  const password = override?.password ?? 'SecurePass1!';
  const passwordHash = await hash(password, TEST_BCRYPT_COST);
  const salt = passwordHash.substring(0, 29);

  return prismaTest.user.create({
    data: {
      email: override?.email ?? 'user@test.com',
      username: 'testuser',
      fullName: 'Test User',
      cpf: '000.000.000-00',
      matricula: 'T001',
      mustChangePassword: override?.mustChangePassword ?? false,
      active: override?.active ?? true,
      passwordHash,
      salt,
    },
  });
}
