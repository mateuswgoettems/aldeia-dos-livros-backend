import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { OperatorService } from './operator.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockUser = { findFirst: jest.fn() };

const mockPrisma = {
  operator: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: mockUser,
};

const validInput = {
  email: 'op@test.com',
  username: 'operator1',
  fullName: 'Operator One',
  password: 'SecurePass1!',
};

describe('OperatorService', () => {
  let service: OperatorService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockUser.findFirst.mockResolvedValue(null);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OperatorService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<OperatorService>(OperatorService);
  });

  it('create should hash the password', async () => {
    mockPrisma.operator.findFirst.mockResolvedValueOnce(null);
    mockPrisma.operator.create.mockResolvedValue({ id: 1 });

    await service.create(validInput);

    const createCall = mockPrisma.operator.create.mock.calls[0][0];
    expect(createCall.data.passwordHash).toBeDefined();
    expect(createCall.data.passwordHash).not.toBe(validInput.password);
  });

  it('create should throw ConflictException on duplicate', async () => {
    mockPrisma.operator.findFirst.mockResolvedValueOnce({ id: 1 });
    await expect(service.create(validInput)).rejects.toThrow(ConflictException);
  });

  it('findOne should throw NotFoundException when not found', async () => {
    mockPrisma.operator.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  describe('email shared with users', () => {
    it('create rejects an email used by an active user', async () => {
      mockPrisma.operator.findFirst.mockResolvedValueOnce(null);
      mockUser.findFirst.mockResolvedValueOnce({ id: 5 });
      await expect(service.create(validInput)).rejects.toThrow(
        ConflictException,
      );
      expect(mockUser.findFirst).toHaveBeenCalledWith({
        where: { email: validInput.email, deletedAt: null },
      });
      expect(mockPrisma.operator.create).not.toHaveBeenCalled();
    });

    it('update rejects an email used by an active user', async () => {
      mockPrisma.operator.findFirst.mockResolvedValueOnce({ id: 1 });
      mockUser.findFirst.mockResolvedValueOnce({ id: 5 });
      await expect(service.update(1, { email: 'x@test.com' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('update rejects an email used by another operator', async () => {
      mockPrisma.operator.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
      await expect(service.update(1, { email: 'x@test.com' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('update accepts a free email, excluding its own id', async () => {
      mockPrisma.operator.findFirst
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce(null);
      mockPrisma.operator.update.mockResolvedValue({ id: 1 });
      await service.update(1, { email: 'x@test.com' });
      expect(mockPrisma.operator.findFirst).toHaveBeenLastCalledWith({
        where: { email: 'x@test.com', deletedAt: null, id: { not: 1 } },
      });
      expect(mockPrisma.operator.update).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('revokes the tokens issued before a password reset', async () => {
      mockPrisma.operator.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.operator.update.mockResolvedValue({ id: 1 });

      await service.update(1, { password: 'NewPass1!' });

      const updateCall = mockPrisma.operator.update.mock.calls[0][0];
      expect(updateCall.data.passwordHash).toBeDefined();
      expect(updateCall.data.tokenVersion).toEqual({ increment: 1 });
    });

    it('leaves the token version alone when the password is untouched', async () => {
      mockPrisma.operator.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.operator.update.mockResolvedValue({ id: 1 });

      await service.update(1, { fullName: 'Grace Hopper' });

      const updateCall = mockPrisma.operator.update.mock.calls[0][0];
      expect(updateCall.data.tokenVersion).toBeUndefined();
    });
  });
});
