import { Copy } from '@prisma/client';
import { CopyObject } from './copy.type';

/**
 * Maps a persisted Copy row onto the GraphQL object exposed to clients,
 * dropping persistence-only fields (deletedAt, relations).
 */
export function toCopyObject(entity: Copy): CopyObject {
  return {
    id: entity.id,
    code: entity.code,
    status: entity.status,
    publicationId: entity.publicationId,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
