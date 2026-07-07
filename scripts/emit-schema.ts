/**
 * Emits src/schema.gql without booting the HTTP server or touching the
 * database — byte-identical to what GraphQLModule writes on boot
 * (autoSchemaFile + sortSchema). Used by CI to guarantee the committed
 * schema is always current and to publish it to GraphOS.
 */
import { NestFactory } from '@nestjs/core';
import {
  GraphQLSchemaBuilderModule,
  GraphQLSchemaFactory,
} from '@nestjs/graphql';
import { lexicographicSortSchema, printSchema } from 'graphql';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AuthResolver } from '../src/auth/presentation/auth.resolver';
import { AuthorResolver } from '../src/author/presentation/author.resolver';
import { CopyResolver } from '../src/copy/presentation/copy.resolver';
import { LoanResolver } from '../src/loan/presentation/loan.resolver';
import { OperatorResolver } from '../src/operator/presentation/operator.resolver';
import { PublicationTypeResolver } from '../src/publication-type/presentation/publication-type.resolver';
import { PublicationResolver } from '../src/publication/presentation/publication.resolver';
import { ReturnResolver } from '../src/return/presentation/return.resolver';
import { StatsResolver } from '../src/stats/presentation/stats.resolver';
import { UserResolver } from '../src/user/presentation/user.resolver';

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
