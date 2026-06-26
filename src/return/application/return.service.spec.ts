import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { ReturnService } from './return.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  return: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  loan: { findFirst: jest.fn() },
  copy: { update: jest.fn() },
  $transaction: jest.fn(),
};

const createInput = {
  loanId: 1,
  operatorId: 1,
  returnDate: '2025-12-01',
};

describe('ReturnService', () => {
  let service: ReturnService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReturnService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<ReturnService>(ReturnService);
  });

  describe('create', () => {
    it('should create a return and set copy status back to AVAILABLE', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
        copy: { status: CopyStatus.BORROWED },
      });
      const mockReturn = { id: 1, loanId: 1 };
      mockPrisma.$transaction.mockResolvedValue([mockReturn, {}]);

      const result = await service.create(createInput);

      expect(result).toEqual(mockReturn);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should throw NotFoundException when loan does not exist', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await expect(service.create(createInput)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when loan already returned', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: { id: 99 },
        copy: { status: CopyStatus.AVAILABLE },
      });
      await expect(service.create(createInput)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when return not found', async () => {
      mockPrisma.return.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });
});
