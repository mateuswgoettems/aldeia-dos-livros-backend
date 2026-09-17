import { Loan, Operator } from '@prisma/client';
import { toReturnObject, ReturnWithRelations } from './return.mapper';

describe('toReturnObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const operator: Operator = {
    id: 1,
    email: 'op@aldeia.dev',
    username: 'op',
    fullName: 'Grace Hopper',
    passwordHash: 'hashed',
    salt: 'salt',
    tokenVersion: 0,
    confirmationToken: null,
    recoverToken: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const loan: Loan = {
    id: 50,
    loanDateTime: now,
    expectedReturnDate: now,
    operatorId: 1,
    copyId: 3,
    userId: 2,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const base: ReturnWithRelations = {
    id: 70,
    returnDate: now,
    returnTime: now,
    loanId: 50,
    operatorId: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    operator,
    loan,
  };

  it('maps the nested operator and loan', () => {
    const result = toReturnObject(base);

    expect(result.id).toBe(70);
    expect(result.loanId).toBe(50);
    expect(result.operator?.id).toBe(1);
    expect(result.loan?.id).toBe(50);
  });

  it('strips credentials from the nested operator', () => {
    const result = toReturnObject(base);

    expect(result.operator).not.toHaveProperty('passwordHash');
    expect(result.operator).not.toHaveProperty('salt');
  });

  it('handles a return queried without included relations', () => {
    const result = toReturnObject({ ...base, operator: null, loan: null });

    expect(result.operator).toBeUndefined();
    expect(result.loan).toBeUndefined();
  });
});
