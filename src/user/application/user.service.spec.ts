import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { UserService } from './user.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  user: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  operator: { findFirst: jest.fn() },
  loan: {
    findFirst: jest.fn(),
  },
  $transaction: jest.fn(),
};

const validInput = {
  cpf: '000.000.000-00',
  matricula: 'A001',
  fullName: 'Alice Test',
  username: 'alice',
  email: 'alice@test.com',
  password: 'SecurePass1!',
};

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.operator.findFirst.mockResolvedValue(null);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  });

  describe('create', () => {
    it('should hash the password before saving', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValue({ id: 1, ...validInput });

      await service.create(validInput);

      const createCall = mockPrisma.user.create.mock.calls[0][0];
      expect(createCall.data.passwordHash).toBeDefined();
      expect(createCall.data.passwordHash).not.toBe(validInput.password);
      expect(createCall.data.password).toBeUndefined();
    });

    it('should default role to STUDENT', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValue({ id: 1 });

      await service.create(validInput);

      const createCall = mockPrisma.user.create.mock.calls[0][0];
      expect(createCall.data.role).toBe(UserRole.STUDENT);
    });

    it('should throw ConflictException when email/cpf/username already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce({ id: 99 });
      await expect(service.create(validInput)).rejects.toThrow(
        ConflictException,
      );
    });

    it('persists mustChangePassword when the password is provisional', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValue({ id: 1 });

      await service.create({ ...validInput, mustChangePassword: true });

      const createCall = mockPrisma.user.create.mock.calls[0][0];
      expect(createCall.data.mustChangePassword).toBe(true);
    });

    it('defaults mustChangePassword to false', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValue({ id: 1 });

      await service.create(validInput);

      const createCall = mockPrisma.user.create.mock.calls[0][0];
      expect(createCall.data.mustChangePassword).toBe(false);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when user not found', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('email shared with operators', () => {
    it('create rejects an email used by an active operator', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce(null);
      mockPrisma.operator.findFirst.mockResolvedValueOnce({ id: 5 });
      await expect(service.create(validInput)).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.operator.findFirst).toHaveBeenCalledWith({
        where: { email: validInput.email, deletedAt: null },
      });
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('update rejects an email used by an active operator', async () => {
      mockPrisma.user.findFirst.mockResolvedValueOnce({ id: 1 });
      mockPrisma.operator.findFirst.mockResolvedValueOnce({ id: 5 });
      await expect(service.update(1, { email: 'x@test.com' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('update rejects an email used by another user', async () => {
      mockPrisma.user.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
      await expect(service.update(1, { email: 'x@test.com' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('update accepts a free email, excluding its own id', async () => {
      mockPrisma.user.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce(null);
      mockPrisma.user.update.mockResolvedValue({ id: 1 });
      await service.update(1, { email: 'x@test.com' });
      expect(mockPrisma.user.findFirst).toHaveBeenLastCalledWith({
        where: { email: 'x@test.com', deletedAt: null, id: { not: 1 } },
      });
      expect(mockPrisma.user.update).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should re-hash password when it is updated', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.update(1, { password: 'NewPass1!' });

      const updateCall = mockPrisma.user.update.mock.calls[0][0];
      expect(updateCall.data.passwordHash).toBeDefined();
    });

    it('should not include password in update data', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.update(1, { fullName: 'Alice Updated' });

      const updateCall = mockPrisma.user.update.mock.calls[0][0];
      expect(updateCall.data.password).toBeUndefined();
      expect(updateCall.data.passwordHash).toBeUndefined();
    });

    it('revokes the tokens issued before a password reset', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.update(1, { password: 'NewPass1!' });

      const updateCall = mockPrisma.user.update.mock.calls[0][0];
      expect(updateCall.data.tokenVersion).toEqual({ increment: 1 });
    });

    it('leaves the token version alone when the password is untouched', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.update(1, { fullName: 'Alice Updated' });

      const updateCall = mockPrisma.user.update.mock.calls[0][0];
      expect(updateCall.data.tokenVersion).toBeUndefined();
    });
  });

  describe('setActive', () => {
    it('revokes tokens when deactivating', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.setActive(1, false);

      const { data } = mockPrisma.user.update.mock.calls[0][0];
      expect(data.active).toBe(false);
      expect(data.tokenVersion).toEqual({ increment: 1 });
    });

    it('does not bump the token version when activating', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.user.update.mockResolvedValue({ id: 1 });

      await service.setActive(1, true);

      const { data } = mockPrisma.user.update.mock.calls[0][0];
      expect(data.active).toBe(true);
      expect(data.tokenVersion).toBeUndefined();
    });
  });

  describe('remove', () => {
    it('should soft-delete the user when all loans are returned', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      mockPrisma.user.update.mockResolvedValue({ id: 1 });
      expect(await service.remove(1)).toBe(true);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
          cpf: 'del-1',
          username: 'deleted_1',
          email: 'deleted-1@anonymized.invalid',
          fullName: 'Removed user',
          active: false,
          phone: null,
          addressNumber: null,
          recoverToken: null,
          tokenVersion: { increment: 1 },
        }),
      });
    });

    it('blocks deletion when the user has an open loan', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.loan.findFirst.mockResolvedValue({ id: 7 });

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });
  });

  it('returns paginated result with correct totalPages', async () => {
    const fakeUsers = [{ id: 1, fullName: 'Alice', deletedAt: null }];
    mockPrisma.user.findMany = jest.fn().mockResolvedValue(fakeUsers);
    mockPrisma.user.count = jest.fn().mockResolvedValue(45);
    mockPrisma.$transaction = jest
      .fn()
      .mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));

    const result = await service.findAll({ page: 2, limit: 10 });

    expect(result.total).toBe(45);
    expect(result.totalPages).toBe(5);
    expect(result.page).toBe(2);
  });

  describe('findAll filter', () => {
    beforeEach(() => {
      mockPrisma.user.findMany = jest.fn().mockResolvedValue([]);
      mockPrisma.user.count = jest.fn().mockResolvedValue(0);
      mockPrisma.$transaction = jest
        .fn()
        .mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));
    });

    const wheres = () => [
      mockPrisma.user.findMany.mock.calls[0][0].where,
      mockPrisma.user.count.mock.calls[0][0].where,
    ];

    it('adds insensitive OR clauses for search', async () => {
      await service.findAll(undefined, { search: ' maria ' });
      const expected = {
        deletedAt: null,
        OR: ['fullName', 'email', 'username', 'cpf', 'matricula'].map((f) => ({
          [f]: { contains: 'maria', mode: 'insensitive' },
        })),
      };
      expect(wheres()).toEqual([expected, expected]);
    });

    it('filters by active', async () => {
      await service.findAll(undefined, { active: true });
      expect(wheres()).toEqual([
        { deletedAt: null, active: true },
        { deletedAt: null, active: true },
      ]);
    });

    it('keeps the default where without filter', async () => {
      await service.findAll();
      expect(wheres()).toEqual([{ deletedAt: null }, { deletedAt: null }]);
    });
  });
});
