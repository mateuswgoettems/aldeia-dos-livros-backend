import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { AuthorRole } from '@prisma/client';

registerEnumType(AuthorRole, { name: 'AuthorRole' });

@ObjectType()
export class AuthorObject {
  @Field(() => Int)
  id: number;

  @Field()
  name: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
