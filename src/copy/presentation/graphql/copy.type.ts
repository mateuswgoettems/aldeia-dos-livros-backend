import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { CopyStatus } from '@prisma/client';

registerEnumType(CopyStatus, { name: 'CopyStatus' });

@ObjectType()
export class CopyObject {
  @Field(() => Int)
  id: number;

  @Field()
  code: string;

  @Field(() => CopyStatus)
  status: CopyStatus;

  @Field(() => Int)
  publicationId: number;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
