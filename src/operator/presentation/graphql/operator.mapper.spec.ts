import { Operator } from '@prisma/client';
import { toOperatorObject } from './operator.mapper';

describe('toOperatorObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const baseOperator: Operator = {
    id: 7,
    email: 'op@aldeia.dev',
    username: 'op',
    fullName: 'Grace Hopper',
    passwordHash: 'hashed-secret',
    salt: 'salty',
    tokenVersion: 0,
    confirmationToken: 'confirm-token',
    recoverToken: 'recover-token',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  it('never exposes credentials, recovery tokens or soft-delete metadata', () => {
    const result = toOperatorObject(baseOperator);

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('salt');
    expect(result).not.toHaveProperty('confirmationToken');
    expect(result).not.toHaveProperty('recoverToken');
    expect(result).not.toHaveProperty('deletedAt');
  });

  it('maps the public fields through unchanged', () => {
    const result = toOperatorObject(baseOperator);

    expect(result).toEqual({
      id: 7,
      email: 'op@aldeia.dev',
      username: 'op',
      fullName: 'Grace Hopper',
      createdAt: now,
      updatedAt: now,
    });
  });
});
