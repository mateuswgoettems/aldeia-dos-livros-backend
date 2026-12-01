/**
 * Emits src/schema.gql without booting the HTTP server or touching the
 * database, for CI to check and publish to GraphOS.
 *
 * Runs from dist (`yarn schema:emit` builds first): the @nestjs/graphql CLI
 * plugin (introspectComments) only applies under `nest build`, so emitting
 * from the TypeScript sources would drop the descriptions it derives from
 * comments and diverge from the schema the server actually serves.
 */
import { NestFactory } from '@nestjs/core';
import {
  GraphQLSchemaBuilderModule,
  GraphQLSchemaFactory,
} from '@nestjs/graphql';
import { lexicographicSortSchema, printSchema } from 'graphql';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AuthResolver } from './auth/presentation/auth.resolver';
import { AuthorResolver } from './author/presentation/author.resolver';
import { CopyResolver } from './copy/presentation/copy.resolver';
import { LoanResolver } from './loan/presentation/loan.resolver';
import { OperatorResolver } from './operator/presentation/operator.resolver';
import { PublicationTypeResolver } from './publication-type/presentation/publication-type.resolver';
import { PublicationResolver } from './publication/presentation/publication.resolver';
import { ReturnResolver } from './return/presentation/return.resolver';
import { StatsResolver } from './stats/presentation/stats.resolver';
import { UserResolver } from './user/presentation/user.resolver';

const GENERATED_BANNER = `# ------------------------------------------------------
# THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
# ------------------------------------------------------

`;

async function main() {
  const app = await NestFactory.create(GraphQLSchemaBuilderModule, {
    logger: false,
  });
  await app.init();

  const factory = app.get(GraphQLSchemaFactory);
  const schema = await factory.create([
    AuthResolver,
    AuthorResolver,
    CopyResolver,
    LoanResolver,
    OperatorResolver,
    PublicationTypeResolver,
    PublicationResolver,
    ReturnResolver,
    StatsResolver,
    UserResolver,
  ]);

  const target = join(process.cwd(), 'src/schema.gql');
  writeFileSync(
    target,
    GENERATED_BANNER + printSchema(lexicographicSortSchema(schema)),
  );
  console.log(`Schema written to ${target}`);

  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
