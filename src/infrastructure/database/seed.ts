import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_OPERATOR_EMAIL;
  const username = process.env.SEED_OPERATOR_USERNAME;
  const fullName = process.env.SEED_OPERATOR_FULLNAME;
  const password = process.env.SEED_OPERATOR_PASSWORD;

  if (!email || !username || !fullName || !password) {
    throw new Error(
      'Missing required env vars: SEED_OPERATOR_EMAIL, SEED_OPERATOR_USERNAME, SEED_OPERATOR_FULLNAME, SEED_OPERATOR_PASSWORD',
    );
  }

  const passwordHash = await hash(password, 10);
  const salt = passwordHash.substring(0, 29);

  const operator = await prisma.operator.upsert({
    where: { email },
    update: {},
    create: { email, username, fullName, passwordHash, salt },
  });

  console.log(`Seed operator ready: ${operator.email} (id=${operator.id})`);

  const publicationTypeDescriptions = [
    'Livro',
    'Revista',
    'HQ',
    'Mangá',
    'Graphic Novel',
    'Conto',
    'Poesia',
    'Enciclopédia',
  ];

  const existingTypes = await prisma.publicationType.findMany({
    select: { description: true },
  });
  const existingDescriptions = new Set(existingTypes.map((t) => t.description));
  const toCreate = publicationTypeDescriptions.filter(
    (d) => !existingDescriptions.has(d),
  );

  if (toCreate.length > 0) {
    await prisma.publicationType.createMany({
      data: toCreate.map((description) => ({ description })),
    });
  }

  console.log(
    `Seed publication types ready: ${publicationTypeDescriptions.join(', ')}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
