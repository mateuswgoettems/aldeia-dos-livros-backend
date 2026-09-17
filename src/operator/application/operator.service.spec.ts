import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { OperatorService } from './operator.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  operator: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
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
