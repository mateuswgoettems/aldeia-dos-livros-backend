import { Field, Int, ObjectType } from '@nestjs/graphql';

// Aggregate counts only: safe for anonymous consumption (home page). Never
// expose individual records here.
@ObjectType({ description: 'Library-wide totals shown on the home page.' })
export class LibraryStatsObject {
  @Field(() => Int)
  publications: number;

  @Field(() => Int)
  copies: number;

  @Field(() => Int, { description: 'Copies free to lend right now.' })
  availableCopies: number;

  @Field(() => Int)
  activeReaders: number;
}
