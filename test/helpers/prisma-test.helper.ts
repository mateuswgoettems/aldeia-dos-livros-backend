import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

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
  const salt = await bcrypt.genSalt();
  const passwordHash = await bcrypt.hash(password, salt);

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
  }>,
) {
  const password = override?.password ?? 'SecurePass1!';
  const salt = await bcrypt.genSalt();
  const passwordHash = await bcrypt.hash(password, salt);

  return prismaTest.user.create({
    data: {
      email: override?.email ?? 'user@test.com',
      username: 'testuser',
      fullName: 'Test User',
      cpf: '000.000.000-00',
      matricula: 'T001',
      passwordHash,
      salt,
    },
  });
}
