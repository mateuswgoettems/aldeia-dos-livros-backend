import { User, UserRole } from '@prisma/client';
import { toUserObject } from './user.mapper';

describe('toUserObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const baseUser: User = {
    id: 1,
    cpf: '000.000.000-00',
    matricula: 'M001',
    active: true,
    fullName: 'Ada Lovelace',
    username: 'ada',
    email: 'ada@aldeia.dev',
    passwordHash: 'hashed-secret',
    salt: 'salty',
    role: UserRole.STUDENT,
    mustChangePassword: false,
    tokenVersion: 0,
    profession: null,
    gender: null,
    streetAddress: null,
    addressNumber: null,
    neighborhood: null,
    uf: null,
    phone: null,
    confirmationToken: 'confirm-token',
    recoverToken: 'recover-token',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  it('never exposes credentials, recovery tokens or soft-delete metadata', () => {
    const result = toUserObject(baseUser);

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('salt');
    expect(result).not.toHaveProperty('confirmationToken');
    expect(result).not.toHaveProperty('recoverToken');
    expect(result).not.toHaveProperty('deletedAt');
  });

  it('normalizes Prisma null optionals to undefined', () => {
    const result = toUserObject(baseUser);

    expect(result.profession).toBeUndefined();
    expect(result.gender).toBeUndefined();
    expect(result.streetAddress).toBeUndefined();
    expect(result.addressNumber).toBeUndefined();
    expect(result.neighborhood).toBeUndefined();
    expect(result.uf).toBeUndefined();
    expect(result.phone).toBeUndefined();
  });

  it('passes scalar and present optional fields through unchanged', () => {
    const result = toUserObject({
      ...baseUser,
      profession: 'Engineer',
      uf: 'SP',
      addressNumber: 42,
    });

    expect(result.id).toBe(1);
    expect(result.cpf).toBe('000.000.000-00');
    expect(result.email).toBe('ada@aldeia.dev');
    expect(result.role).toBe(UserRole.STUDENT);
    expect(result.profession).toBe('Engineer');
    expect(result.uf).toBe('SP');
    expect(result.addressNumber).toBe(42);
    expect(result.createdAt).toBe(now);
    expect(result.updatedAt).toBe(now);
  });
});
