import { User } from '@prisma/client';
import { UserObject } from './user.type';

/**
 * Maps a persisted User row onto the GraphQL object exposed to clients.
 *
 * Two responsibilities beyond a plain copy:
 *  - strips credentials (passwordHash, salt) and recovery tokens so they never
 *    leak past the persistence/presentation boundary;
 *  - normalizes Prisma's `null` optionals to `undefined`, which is what the
 *    GraphQL ObjectType (and nullable @Field) actually expects.
 */
export function toUserObject(entity: User): UserObject {
  return {
    id: entity.id,
    cpf: entity.cpf,
    matricula: entity.matricula,
    active: entity.active,
    fullName: entity.fullName,
    username: entity.username,
    email: entity.email,
    role: entity.role,
    profession: entity.profession ?? undefined,
    gender: entity.gender ?? undefined,
    streetAddress: entity.streetAddress ?? undefined,
    addressNumber: entity.addressNumber ?? undefined,
    neighborhood: entity.neighborhood ?? undefined,
    uf: entity.uf ?? undefined,
    phone: entity.phone ?? undefined,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
