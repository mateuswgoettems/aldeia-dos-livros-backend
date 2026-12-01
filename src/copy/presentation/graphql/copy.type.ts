import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { CopyStatus } from '@prisma/client';
import { PublicationObject } from '../../../publication/presentation/graphql/publication.type';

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

  @Field(() => PublicationObject, { nullable: true })
  publication?: PublicationObject;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
