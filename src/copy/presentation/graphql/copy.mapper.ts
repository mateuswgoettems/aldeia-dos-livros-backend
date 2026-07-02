import { Copy, Publication } from '@prisma/client';
import { CopyObject } from './copy.type';
import { toPublicationObject } from '../../../publication/presentation/graphql/publication.mapper';

/**
 * Copy as returned by the service queries: scalar columns plus any `include`d
 * relations. The publication is optional so the same mapper serves queries
 * that load it (loans) and queries that don't (copy lists).
 */
export type CopyWithRelations = Copy & {
  publication?: Publication | null;
};

/**
 * Maps a persisted Copy row onto the GraphQL object exposed to clients,
 * dropping persistence-only fields (deletedAt).
 */
export function toCopyObject(entity: CopyWithRelations): CopyObject {
  return {
    id: entity.id,
    code: entity.code,
    status: entity.status,
    publicationId: entity.publicationId,
    publication: entity.publication
      ? toPublicationObject(entity.publication)
      : undefined,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
