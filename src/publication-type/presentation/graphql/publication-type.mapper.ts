import { PublicationType } from '@prisma/client';
import { PublicationTypeObject } from './publication-type.type';

/**
 * Maps a persisted PublicationType row onto the GraphQL object exposed to
 * clients, deliberately dropping persistence-only fields (deletedAt, relations).
 */
export function toPublicationTypeObject(
  entity: PublicationType,
): PublicationTypeObject {
  return {
    id: entity.id,
    description: entity.description,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
