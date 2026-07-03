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

  if (process.env.SEED_SAMPLE_DATA === 'true') {
    if (process.env.NODE_ENV === 'production') {
      // The sample users ship with a well-known password; never allow them
      // anywhere near a production database.
      throw new Error('SEED_SAMPLE_DATA is not allowed in production');
    }
    await seedSampleData(operator.id);
  } else {
    console.log('Sample data skipped (set SEED_SAMPLE_DATA=true to seed it)');
  }
}

/**
 * Fictional-but-plausible catalog, users and loans for development and
 * manual testing. Idempotent: skips entirely when the sample users exist.
 */
async function seedSampleData(operatorId: number) {
  const marker = await prisma.user.findUnique({
    where: { email: 'ana@teste.aldeia.dev' },
  });
  if (marker) {
    console.log('Sample data already present, skipping');
    return;
  }

  const livro = await prisma.publicationType.findFirstOrThrow({
    where: { description: 'Livro' },
  });

  const catalog: {
    title: string;
    year: number;
    author: string;
    isbn: string;
    copies: number;
  }[] = [
    {
      title: 'Dom Casmurro',
      year: 1899,
      author: 'Machado de Assis',
      isbn: '978-85-359-0277-1',
      copies: 3,
    },
    {
      title: 'Memórias Póstumas de Brás Cubas',
      year: 1881,
      author: 'Machado de Assis',
      isbn: '978-85-359-0278-8',
      copies: 2,
    },
    {
      title: 'A Hora da Estrela',
      year: 1977,
      author: 'Clarice Lispector',
      isbn: '978-85-325-0512-4',
      copies: 2,
    },
    {
      title: 'Capitães da Areia',
      year: 1937,
      author: 'Jorge Amado',
      isbn: '978-85-359-1406-4',
      copies: 3,
    },
    {
      title: 'Gabriela, Cravo e Canela',
      year: 1958,
      author: 'Jorge Amado',
      isbn: '978-85-359-1407-1',
      copies: 2,
    },
    {
      title: 'Vidas Secas',
      year: 1938,
      author: 'Graciliano Ramos',
      isbn: '978-85-010-0421-5',
      copies: 2,
    },
    {
      title: 'Reinações de Narizinho',
      year: 1931,
      author: 'Monteiro Lobato',
      isbn: '978-85-250-4695-1',
      copies: 3,
    },
    {
      title: 'Ou Isto ou Aquilo',
      year: 1964,
      author: 'Cecília Meireles',
      isbn: '978-85-250-4696-8',
      copies: 2,
    },
  ];

  const authorIds = new Map<string, number>();
  let copySeq = 1;
  const copyIdsByTitle = new Map<string, number[]>();

  for (const item of catalog) {
    let authorId = authorIds.get(item.author);
    if (!authorId) {
      const author = await prisma.author.create({
        data: { name: item.author },
      });
      authorId = author.id;
      authorIds.set(item.author, authorId);
    }

    const publication = await prisma.publication.create({
      data: {
        title: item.title,
        publicationYear: item.year,
        isbn: item.isbn,
        publicationTypeId: livro.id,
        authors: { create: [{ authorId, role: 'MAIN_AUTHOR' }] },
      },
    });

    const ids: number[] = [];
    for (let i = 0; i < item.copies; i++) {
      const copy = await prisma.copy.create({
        data: {
          publicationId: publication.id,
          code: `S${String(copySeq++).padStart(4, '0')}`,
        },
      });
      ids.push(copy.id);
    }
    copyIdsByTitle.set(item.title, ids);
  }

  const passwordHash = await hash('Test@123', 10);
  const salt = passwordHash.substring(0, 29);
  const sampleUsers = [
    {
      email: 'ana@teste.aldeia.dev',
      username: 'ana',
      fullName: 'Ana Souza',
      cpf: '101.101.101-01',
      matricula: 'S0001',
      role: 'STUDENT',
      active: true,
    },
    {
      email: 'bruno@teste.aldeia.dev',
      username: 'bruno',
      fullName: 'Bruno Lima',
      cpf: '202.202.202-02',
      matricula: 'S0002',
      role: 'PROFESSOR',
      active: true,
    },
    {
      email: 'carla@teste.aldeia.dev',
      username: 'carla',
      fullName: 'Carla Nunes',
      cpf: '303.303.303-03',
      matricula: 'S0003',
      role: 'STAFF',
      active: true,
    },
    {
      email: 'diego@teste.aldeia.dev',
      username: 'diego',
      fullName: 'Diego Prado (revogado)',
      cpf: '404.404.404-04',
      matricula: 'S0004',
      role: 'STUDENT',
      active: false,
    },
  ] as const;

  const userIds: number[] = [];
  for (const u of sampleUsers) {
    const user = await prisma.user.create({
      data: { ...u, passwordHash, salt },
    });
    userIds.push(user.id);
  }

  const day = 24 * 60 * 60 * 1000;
  const [domCasmurro] = copyIdsByTitle.get('Dom Casmurro')!;
  const [horaDaEstrela] = copyIdsByTitle.get('A Hora da Estrela')!;
  const [vidasSecas] = copyIdsByTitle.get('Vidas Secas')!;
  const anaId = userIds[0];
  const brunoId = userIds[1];

  // Active loan (Ana, due next week)
  await prisma.loan.create({
    data: {
      loanDateTime: new Date(Date.now() - 2 * day),
      expectedReturnDate: new Date(Date.now() + 7 * day),
      copyId: domCasmurro,
      userId: anaId,
      operatorId,
    },
  });
  await prisma.copy.update({
    where: { id: domCasmurro },
    data: { status: 'BORROWED' },
  });

  // Overdue loan (Bruno, due last week)
  await prisma.loan.create({
    data: {
      loanDateTime: new Date(Date.now() - 15 * day),
      expectedReturnDate: new Date(Date.now() - 7 * day),
      copyId: horaDaEstrela,
      userId: brunoId,
      operatorId,
    },
  });
  await prisma.copy.update({
    where: { id: horaDaEstrela },
    data: { status: 'BORROWED' },
  });

  // Returned loan (Ana, finished last month)
  const returned = await prisma.loan.create({
    data: {
      loanDateTime: new Date(Date.now() - 40 * day),
      expectedReturnDate: new Date(Date.now() - 30 * day),
      copyId: vidasSecas,
      userId: anaId,
      operatorId,
    },
  });
  await prisma.return.create({
    data: {
      loanId: returned.id,
      operatorId,
      returnDate: new Date(Date.now() - 32 * day),
      returnTime: new Date(Date.now() - 32 * day),
    },
  });

  console.log(
    `Sample data ready: ${catalog.length} publications, ${copySeq - 1} copies, ` +
      `${sampleUsers.length} users (password Test@123, diego revoked), 3 loans`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
