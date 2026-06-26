import { Field, Int, ObjectType } from '@nestjs/graphql';
import { PublicationTypeObject } from '../../../publication-type/presentation/graphql/publication-type.type';
import { AuthorObject } from '../../../author/presentation/graphql/author.type';

@ObjectType()
export class PublicationObject {
  @Field(() => Int)
  id: number;

  @Field()
  title: string;

  @Field(() => Int)
  publicationYear: number;

  @Field({ nullable: true })
  isbn?: string;

  @Field({ nullable: true })
  publisher?: string;

  @Field({ nullable: true })
  edition?: string;

  @Field({ nullable: true })
  coverUrl?: string;

  @Field(() => Int)
  publicationTypeId: number;

  @Field(() => PublicationTypeObject, { nullable: true })
  publicationType?: PublicationTypeObject;

  @Field(() => [AuthorObject], { nullable: true })
  authors?: AuthorObject[];

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class PaginatedPublicationsObject {
  @Field(() => [PublicationObject])
  items: PublicationObject[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  totalPages: number;
}
