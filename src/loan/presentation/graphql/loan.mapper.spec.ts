import {
  Copy,
  CopyStatus,
  Operator,
  Return,
  User,
  UserRole,
} from '@prisma/client';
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
    tokenVersion: 0,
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
    mustChangePassword: false,
    tokenVersion: 0,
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

  it('exposes returnDate when the return relation is included', () => {
    const returnEntity: Return = {
      id: 7,
      returnDate: new Date('2026-01-05T00:00:00.000Z'),
      returnTime: new Date('2026-01-05T14:30:00.000Z'),
      loanId: 99,
      operatorId: 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const result = toLoanObject({ ...base, return: returnEntity });

    expect(result.returnDate).toEqual(new Date('2026-01-05T00:00:00.000Z'));
  });

  it('leaves returnDate undefined for loans not yet returned', () => {
    const result = toLoanObject(base);

    expect(result.returnDate).toBeUndefined();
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

  describe('isOverdue (library timezone)', () => {
    const due = new Date('2026-11-25T00:00:00Z');
    afterEach(() => jest.useRealTimers());

    it.each([
      ['2026-11-25T00:30:00Z', false], // 24/11 21:30 BRT
      ['2026-11-26T02:00:00Z', false], // 25/11 23:00 BRT, still the due day
      ['2026-11-26T03:00:00Z', true], // 26/11 00:00 BRT
    ])('at %s isOverdue is %s', (instant, expected) => {
      jest.useFakeTimers().setSystemTime(new Date(instant));
      expect(toLoanObject({ ...base, expectedReturnDate: due }).isOverdue).toBe(
        expected,
      );
    });

    it('never flags a returned loan', () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-30T12:00:00Z'));
      const returned = {
        id: 1,
        loanId: base.id,
        returnDate: now,
        operatorId: 1,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      } as unknown as Return;
      expect(
        toLoanObject({ ...base, expectedReturnDate: due, return: returned })
          .isOverdue,
      ).toBe(false);
    });
  });
});
