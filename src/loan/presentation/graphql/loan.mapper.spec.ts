import { Copy, CopyStatus, Operator, User, UserRole } from '@prisma/client';
import { toLoanObject, LoanWithRelations } from './loan.mapper';

describe('toLoanObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const operator: Operator = {
    id: 1,
    email: 'op@aldeia.dev',
    username: 'op',
    fullName: 'Grace Hopper',
    passwordHash: 'hashed',
    salt: 'salt',
    confirmationToken: null,
    recoverToken: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const user: User = {
    id: 2,
    cpf: '000.000.000-00',
    matricula: 'M001',
    active: true,
    fullName: 'Ada Lovelace',
    username: 'ada',
    email: 'ada@aldeia.dev',
    passwordHash: 'hashed',
    salt: 'salt',
    role: UserRole.STUDENT,
    profession: null,
    gender: null,
    streetAddress: null,
    addressNumber: null,
    neighborhood: null,
    uf: null,
    phone: null,
    confirmationToken: null,
    recoverToken: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const copy: Copy = {
    id: 3,
    code: '00003',
    status: CopyStatus.BORROWED,
    publicationId: 4,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const base: LoanWithRelations = {
    id: 99,
    loanDateTime: now,
    expectedReturnDate: now,
    operatorId: 1,
    copyId: 3,
    userId: 2,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    operator,
    copy,
    user,
  };

  it('maps the nested operator, copy and user', () => {
    const result = toLoanObject(base);

    expect(result.id).toBe(99);
    expect(result.operator?.id).toBe(1);
    expect(result.copy?.id).toBe(3);
    expect(result.user?.id).toBe(2);
  });

  it('strips credentials transitively from nested user and operator', () => {
    const result = toLoanObject(base);

    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.user).not.toHaveProperty('salt');
    expect(result.operator).not.toHaveProperty('passwordHash');
    expect(result.operator).not.toHaveProperty('salt');
  });

  it('handles a loan queried without included relations', () => {
    const result = toLoanObject({
      ...base,
      operator: null,
      copy: null,
      user: null,
    });

    expect(result.operator).toBeUndefined();
    expect(result.copy).toBeUndefined();
    expect(result.user).toBeUndefined();
  });
});
