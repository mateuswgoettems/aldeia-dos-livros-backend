import { Author } from '@prisma/client';
import { AuthorObject } from './author.type';

/**
 * Maps a persisted Author row onto the GraphQL object exposed to clients,
 * dropping persistence-only fields (deletedAt, junction relations).
 */
export function toAuthorObject(entity: Author): AuthorObject {
  return {
    id: entity.id,
    name: entity.name,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
