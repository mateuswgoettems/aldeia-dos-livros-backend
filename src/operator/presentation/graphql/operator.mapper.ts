import { Operator } from '@prisma/client';
import { OperatorObject } from './operator.type';

/**
 * Maps a persisted Operator row onto the GraphQL object exposed to clients.
 * Critically, this strips the credential fields (passwordHash, salt) and the
 * recovery tokens so they never cross the persistence/presentation boundary.
 */
export function toOperatorObject(entity: Operator): OperatorObject {
  return {
    id: entity.id,
    email: entity.email,
    username: entity.username,
    fullName: entity.fullName,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
