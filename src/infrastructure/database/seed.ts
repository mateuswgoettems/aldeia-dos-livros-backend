import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/bcrypt';
import { ConfigService } from '@nestjs/config';
import { StorageService } from '../../storage/storage.service';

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
 * Covers are copied into our own storage rather than hotlinked: a demo
 * should not go blank because someone else's server is down, or because the
 * room has no internet on the day.
 *
 * Optional by design. With storage unconfigured the constructor throws, and
 * the catalog is seeded without covers instead of failing — the same as when
 * Open Library cannot be reached. Sample data never runs in production, so
 * neither does this.
 */
function coverUploader(): StorageService | null {
  try {
    return new StorageService(new ConfigService());
  } catch {
    console.log('Storage not configured: seeding the catalog without covers');
    return null;
  }
}

async function uploadCover(
  storage: StorageService,
  publicationId: number,
  coverId: number,
): Promise<string | null> {
  // The same key shape the app enforces when an operator uploads a cover,
  // so a seeded one can be replaced like any other.
  const key = `covers/${publicationId}-${Date.now()}.jpg`;

  try {
    const response = await fetch(
      `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`,
    );
    if (!response.ok) return null;

    await storage.putObject(
      key,
      Buffer.from(await response.arrayBuffer()),
      'image/jpeg',
    );
    return storage.buildPublicUrl(key);
  } catch {
    return null;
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
    isbn?: string;
    copies: number;
    /** Open Library cover, fetched and uploaded during the seed. */
    coverId?: number;
  }[] = [
    {
      title: 'Dom Casmurro',
      year: 1899,
      author: 'Machado de Assis',
      isbn: '9788500507007',
      copies: 3,
      coverId: 647501,
    },
    {
      title: 'Memórias Póstumas de Brás Cubas',
      year: 1881,
      author: 'Machado de Assis',
      isbn: '9780195101706',
      copies: 2,
      coverId: 123152,
    },
    {
      title: 'Quincas Borba',
      year: 1891,
      author: 'Machado de Assis',
      isbn: '9782864240808',
      copies: 2,
      coverId: 123420,
    },
    {
      title: 'A Hora da Estrela',
      year: 1977,
      author: 'Clarice Lispector',
      isbn: '9788526502093',
      copies: 2,
      coverId: 650866,
    },
    {
      title: 'Perto do Coração Selvagem',
      year: 1943,
      author: 'Clarice Lispector',
      isbn: '9788532508102',
      copies: 3,
      coverId: 13786858,
    },
    {
      title: 'Laços de Família',
      year: 1960,
      author: 'Clarice Lispector',
      isbn: '9780292724044',
      copies: 2,
    },
    {
      title: 'Capitães da Areia',
      year: 1937,
      author: 'Jorge Amado',
      isbn: '9780143106357',
      copies: 3,
    },
    {
      title: 'Gabriela, Cravo e Canela',
      year: 1958,
      author: 'Jorge Amado',
      isbn: '9788476695814',
      copies: 2,
      coverId: 6980354,
    },
    {
      title: 'Dona Flor e Seus Dois Maridos',
      year: 1966,
      author: 'Jorge Amado',
      copies: 2,
      coverId: 900638,
    },
    {
      title: 'Vidas Secas',
      year: 1938,
      author: 'Graciliano Ramos',
      isbn: '9788501085290',
      copies: 3,
      coverId: 12369687,
    },
    {
      title: 'São Bernardo',
      year: 1934,
      author: 'Graciliano Ramos',
      isbn: '9780720601848',
      copies: 2,
    },
    {
      title: 'Grande Sertão: Veredas',
      year: 1956,
      author: 'João Guimarães Rosa',
      isbn: '9786559210046',
      copies: 2,
      coverId: 13909068,
    },
    {
      title: 'Sagarana',
      year: 1946,
      author: 'João Guimarães Rosa',
      isbn: '9788520919217',
      copies: 2,
      coverId: 10837909,
    },
    {
      title: 'O Cortiço',
      year: 1890,
      author: 'Aluísio Azevedo',
      copies: 1,
      coverId: 8176059,
    },
    {
      title: 'Iracema',
      year: 1865,
      author: 'José de Alencar',
      isbn: '9788516039776',
      copies: 2,
      coverId: 2664651,
    },
    {
      title: 'Senhora',
      year: 1875,
      author: 'José de Alencar',
      isbn: '9788580865912',
      copies: 2,
    },
    {
      title: 'Macunaíma',
      year: 1928,
      author: 'Mário de Andrade',
      isbn: '9780394534121',
      copies: 2,
      coverId: 6921967,
    },
    {
      title: 'O Guarani',
      year: 1857,
      author: 'José de Alencar',
      isbn: '9781521904091',
      copies: 1,
    },
    {
      title: 'A Moreninha',
      year: 1844,
      author: 'Joaquim Manuel de Macedo',
      isbn: '9788508043101',
      copies: 2,
      coverId: 15203760,
    },
    {
      title: 'Memórias de um Sargento de Milícias',
      year: 1852,
      author: 'Manuel Antônio de Almeida',
      isbn: '9788508026869',
      copies: 1,
      coverId: 123863,
    },
    {
      title: 'O Ateneu',
      year: 1888,
      author: 'Raul Pompeia',
      isbn: '9788533903708',
      copies: 2,
      coverId: 12039898,
    },
    {
      title: 'Triste Fim de Policarpo Quaresma',
      year: 1915,
      author: 'Lima Barreto',
      isbn: '9786586490237',
      copies: 2,
    },
    {
      title: 'Os Sertões',
      year: 1902,
      author: 'Euclides da Cunha',
      isbn: '9788500009839',
      copies: 1,
    },
    {
      title: 'A Paixão Segundo G.H.',
      year: 1964,
      author: 'Clarice Lispector',
      isbn: '9788476694077',
      copies: 2,
    },
    {
      title: 'Ensaio Sobre a Cegueira',
      year: 1995,
      author: 'José Saramago',
      isbn: '9789681908713',
      copies: 3,
      coverId: 10482411,
    },
    {
      title: 'Cem Anos de Solidão',
      year: 1967,
      author: 'Gabriel García Márquez',
      copies: 2,
      coverId: 12627383,
    },
    {
      title: 'O Pequeno Príncipe',
      year: 1943,
      author: 'Antoine de Saint-Exupéry',
      isbn: '9786559570737',
      copies: 4,
      coverId: 15231561,
    },
    {
      title: '1984',
      year: 1949,
      author: 'George Orwell',
      isbn: '9780582777316',
      copies: 3,
      coverId: 8745958,
    },
    {
      title: 'A Revolução dos Bichos',
      year: 1945,
      author: 'George Orwell',
      isbn: '9786555790641',
      copies: 2,
      coverId: 15200524,
    },
    {
      title: 'O Alquimista',
      year: 1988,
      author: 'Paulo Coelho',
      isbn: '9781776710676',
      copies: 3,
      coverId: 7414780,
    },
  ];

  const storage = coverUploader();
  const authorIds = new Map<string, number>();
  let copySeq = 1;
  let coversUploaded = 0;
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

    if (storage && item.coverId) {
      const coverUrl = await uploadCover(storage, publication.id, item.coverId);
      if (coverUrl) {
        await prisma.publication.update({
          where: { id: publication.id },
          data: { coverUrl },
        });
        coversUploaded++;
      }
    }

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

  const withCover = catalog.filter((item) => item.coverId).length;
  console.log(
    `Sample data ready: ${catalog.length} publications, ${copySeq - 1} copies, ` +
      `${coversUploaded}/${withCover} covers, ` +
      `${sampleUsers.length} users (password Test@123, diego revoked), 3 loans`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
