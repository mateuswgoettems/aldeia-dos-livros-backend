import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PublicationTypeObject {
  @Field(() => Int)
  id: number;

  @Field()
  description: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
