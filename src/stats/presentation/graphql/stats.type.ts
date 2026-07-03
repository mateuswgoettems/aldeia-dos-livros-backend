import { Field, Int, ObjectType } from '@nestjs/graphql';

/**
 * Aggregate counts only — safe for anonymous consumption (home page). Never
 * expose individual records here.
 */
@ObjectType()
export class LibraryStatsObject {
  @Field(() => Int)
  publications: number;

  @Field(() => Int)
  copies: number;

  @Field(() => Int)
  activeReaders: number;
}
