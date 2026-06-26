import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OperatorObject {
  @Field(() => Int)
  id: number;

  @Field()
  email: string;

  @Field()
  username: string;

  @Field()
  fullName: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
