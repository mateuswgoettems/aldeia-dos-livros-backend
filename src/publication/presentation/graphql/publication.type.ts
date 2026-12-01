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

  @Field(() => Int, {
    nullable: true,
    description:
      'Copies that exist, not counting deleted ones. Present on the publication queries; null when this publication comes nested inside another object.',
  })
  totalCopies?: number;

  @Field(() => Int, {
    nullable: true,
    description:
      'Copies free to lend right now. Present on the publication queries; null when this publication comes nested inside another object.',
  })
  availableCopies?: number;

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

@ObjectType({
  description:
    'Where to upload a cover, and where it will be readable once uploaded.',
})
export class CoverUploadObject {
  @Field({ description: 'Presigned PUT URL, valid for a few minutes.' })
  uploadUrl: string;

  @Field({
    description: 'Hand this back to setPublicationCover once the PUT succeeds.',
  })
  key: string;

  @Field({ description: 'Where the file will be served from.' })
  publicUrl: string;
}
