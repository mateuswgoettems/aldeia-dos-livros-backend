// aldeia-dos-livros-backend/scripts/backfill-unknown-author.ts
import { PrismaClient, AuthorRole } from '@prisma/client';

const UNKNOWN_AUTHOR_NAME = 'Autor desconhecido';

async function main() {
  const prisma = new PrismaClient();
  try {
    let unknownAuthor = await prisma.author.findFirst({
      where: { name: UNKNOWN_AUTHOR_NAME, deletedAt: null },
    });
    if (!unknownAuthor) {
      unknownAuthor = await prisma.author.create({
        data: { name: UNKNOWN_AUTHOR_NAME },
      });
      console.log(`Created placeholder author #${unknownAuthor.id}`);
    }

    const orphanPublications = await prisma.publication.findMany({
      where: { deletedAt: null, authors: { none: {} } },
      select: { id: true, title: true },
    });

    console.log(`Found ${orphanPublications.length} publication(s) without an author`);

    for (const pub of orphanPublications) {
      await prisma.authorPublication.upsert({
        where: { authorId_publicationId: { authorId: unknownAuthor.id, publicationId: pub.id } },
        create: {
          authorId: unknownAuthor.id,
          publicationId: pub.id,
          role: AuthorRole.MAIN_AUTHOR,
        },
        update: {},
      });
      console.log(`  linked "${pub.title}" (#${pub.id}) to placeholder author`);
    }

    console.log('Backfill complete.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
