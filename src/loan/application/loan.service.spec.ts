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

const mockTx = {
  copy: { updateMany: jest.fn(), findFirst: jest.fn() },
  loan: { create: jest.fn() },
};

const createInput = {
  copyId: 1,
  userId: 1,
  expectedReturnDate: '2025-12-31',
};

const SESSION_OPERATOR_ID = 7;

describe('LoanService', () => {
  let service: LoanService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      (run: (tx: typeof mockTx) => unknown) => run(mockTx),
    );
    mockTx.copy.updateMany.mockResolvedValue({ count: 1 });
    mockTx.loan.create.mockResolvedValue({ id: 1, copyId: 1, userId: 1 });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoanService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<LoanService>(LoanService);
  });

  describe('create', () => {
    it('claims the copy and creates the loan in one transaction', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: true });

      const result = await service.create(createInput, SESSION_OPERATOR_ID);

      expect(result).toEqual({ id: 1, copyId: 1, userId: 1 });
      // The claim only matches a copy that is still AVAILABLE, so two
      // operators lending the same copy at once cannot both win.
      expect(mockTx.copy.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            status: CopyStatus.AVAILABLE,
          }),
          data: { status: CopyStatus.BORROWED },
        }),
      );
    });

    it('records the operator from the session, not one sent by the client', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: true });

      await service.create(
        { ...createInput, operatorId: 999 },
        SESSION_OPERATOR_ID,
      );

      const createCall = mockTx.loan.create.mock.calls[0][0] as {
        data: { operatorId: number };
      };
      expect(createCall.data.operatorId).toBe(SESSION_OPERATOR_ID);
    });

    it('rejects a loan for a revoked (inactive) user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: false });

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a loan for a nonexistent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when copy does not exist', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: true });
      mockTx.copy.updateMany.mockResolvedValue({ count: 0 });
      mockTx.copy.findFirst.mockResolvedValue(null);

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(NotFoundException);
      expect(mockTx.loan.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when copy is not AVAILABLE', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, active: true });
      mockTx.copy.updateMany.mockResolvedValue({ count: 0 });
      mockTx.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.BORROWED,
      });

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(BadRequestException);
      expect(mockTx.loan.create).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when loan not found', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    beforeEach(() => mockPrisma.loan.update.mockClear());

    it('should refuse to remove a loan without a return', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({ id: 1, return: null });
      await expect(service.remove(1)).rejects.toThrow(BadRequestException);
      expect(mockPrisma.loan.update).not.toHaveBeenCalled();
    });

    it('should soft-delete a returned loan', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({ id: 1, return: { id: 5 } });
      await expect(service.remove(1)).resolves.toBe(true);
      expect(mockPrisma.loan.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { deletedAt: expect.any(Date) },
      });
    });

    it('should throw NotFoundException when loan is missing', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOverdue', () => {
    afterEach(() => jest.useRealTimers());

    it('compares against the library-timezone date, not the current instant', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-11-25T00:30:00Z'));
      mockPrisma.loan.findMany.mockResolvedValue([]);

      await service.findOverdue();

      expect(mockPrisma.loan.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            expectedReturnDate: { lt: new Date('2026-11-24T00:00:00Z') },
          }),
        }),
      );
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
