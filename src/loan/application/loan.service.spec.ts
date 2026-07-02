import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { LoanService } from './loan.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  loan: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  copy: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findFirst: jest.fn(),
  },
  $transaction: jest.fn(),
};

const createInput = {
  operatorId: 1,
  copyId: 1,
  userId: 1,
  expectedReturnDate: '2025-12-31',
};

describe('LoanService', () => {
  let service: LoanService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoanService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<LoanService>(LoanService);
  });

  describe('create', () => {
    it('should create a loan and update copy status to BORROWED', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.AVAILABLE,
      });
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: true });
      const mockLoan = { id: 1, copyId: 1, userId: 1 };
      mockPrisma.$transaction.mockResolvedValue([mockLoan, { id: 1 }]);

      const result = await service.create(createInput);

      expect(result).toEqual(mockLoan);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('rejects a loan for a revoked (inactive) user', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.AVAILABLE,
      });
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: false });

      await expect(service.create(createInput)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a loan for a nonexistent user', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.AVAILABLE,
      });
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(service.create(createInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when copy does not exist', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue(null);
      await expect(service.create(createInput)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when copy is not AVAILABLE', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.BORROWED,
      });
      await expect(service.create(createInput)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when loan not found', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByUser', () => {
    it('includes the return relation so returned loans can be distinguished', async () => {
      mockPrisma.loan.findMany.mockResolvedValue([]);

      await service.findByUser(2);

      expect(mockPrisma.loan.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 2, deletedAt: null },
          include: expect.objectContaining({ return: true }),
        }),
      );
    });
  });

  it('returns paginated result with correct totalPages', async () => {
    const fakeLoans = [{ id: 1, deletedAt: null }];
    mockPrisma.loan.findMany = jest.fn().mockResolvedValue(fakeLoans);
    mockPrisma.loan.count = jest.fn().mockResolvedValue(7);
    mockPrisma.$transaction = jest
      .fn()
      .mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));

    const result = await service.findAll({ page: 1, limit: 5 });

    expect(result.total).toBe(7);
    expect(result.totalPages).toBe(2);
  });
});
