import {
  Author,
  AuthorPublication,
  Copy,
  Publication,
  PublicationType,
} from '@prisma/client';
import { PublicationObject } from './publication.type';
import { toPublicationTypeObject } from '../../../publication-type/presentation/graphql/publication-type.mapper';
import { toAuthorObject } from '../../../author/presentation/graphql/author.mapper';

/**
 * Publication as returned by the service queries: the scalar columns plus any
 * relations that were `include`d. Relations are optional so the same mapper
 * serves list queries (no copies) and detail queries (with copies).
 */
export type PublicationWithRelations = Publication & {
  publicationType?: PublicationType | null;
  authors?: (AuthorPublication & { author: Author })[];
  copies?: Copy[];
};

/**
 * Counted by the service on the publication queries. A publication that comes
 * nested inside another object (a copy, say) carries no counts, so both the
 * mapper input and the GraphQL fields treat them as optional.
 */
export type CopyCounts = {
  totalCopies: number;
  availableCopies: number;
};

export function toPublicationObject(
  entity: PublicationWithRelations & Partial<CopyCounts>,
): PublicationObject {
  return {
    id: entity.id,
    title: entity.title,
    publicationYear: entity.publicationYear,
    isbn: entity.isbn ?? undefined,
    publisher: entity.publisher ?? undefined,
    edition: entity.edition ?? undefined,
    coverUrl: entity.coverUrl ?? undefined,
    publicationTypeId: entity.publicationTypeId,
    publicationType: entity.publicationType
      ? toPublicationTypeObject(entity.publicationType)
      : undefined,
    // The N:N junction is flattened to the underlying authors for the API.
    authors: entity.authors?.map((link) => toAuthorObject(link.author)),
    totalCopies: entity.totalCopies,
    availableCopies: entity.availableCopies,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
