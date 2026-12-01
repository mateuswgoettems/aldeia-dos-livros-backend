import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CopyStatus, Prisma } from '@prisma/client';
import { ReturnService } from './return.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  return: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  loan: { findFirst: jest.fn() },
  copy: { updateMany: jest.fn() },
  $transaction: jest.fn(),
};

const createInput = { loanId: 1 };

const SESSION_OPERATOR_ID = 7;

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

  describe('findAll', () => {
    it('returns one page at a time, newest first', async () => {
      const rows = [{ id: 2 }, { id: 1 }];
      mockPrisma.return.findMany.mockResolvedValue(rows);
      mockPrisma.return.count.mockResolvedValue(45);
      mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
        Promise.all(ops),
      );

      const result = await service.findAll({ page: 2, limit: 20 });

      expect(result).toMatchObject({ items: rows, total: 45, page: 2 });
      expect(result.totalPages).toBe(3);
      expect(mockPrisma.return.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 20 }),
      );
    });

    it('defaults to the first page when none is asked for', async () => {
      mockPrisma.return.findMany.mockResolvedValue([]);
      mockPrisma.return.count.mockResolvedValue(0);
      mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
        Promise.all(ops),
      );

      await service.findAll();

      expect(mockPrisma.return.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 20 }),
      );
    });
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

      const result = await service.create(createInput, SESSION_OPERATOR_ID);

      expect(result).toEqual(mockReturn);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockPrisma.copy.updateMany).toHaveBeenCalledWith({
        where: { id: 5, status: CopyStatus.BORROWED },
        data: { status: CopyStatus.AVAILABLE },
      });
    });

    it('only flips BORROWED copies, leaving DAMAGED/MAINTENANCE alone', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
      });
      mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
        Promise.all(ops),
      );
      mockPrisma.return.create.mockResolvedValue({ id: 1 });
      mockPrisma.copy.updateMany.mockResolvedValue({ count: 0 });

      await service.create(createInput, SESSION_OPERATOR_ID);

      expect(mockPrisma.copy.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 5, status: CopyStatus.BORROWED },
        }),
      );
    });

    it('records the operator from the session, not one sent by the client', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
      });
      mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
        Promise.all(ops),
      );
      mockPrisma.return.create.mockResolvedValue({ id: 1 });
      mockPrisma.copy.updateMany.mockResolvedValue({});

      await service.create(
        { ...createInput, operatorId: 999 },
        SESSION_OPERATOR_ID,
      );

      expect(mockPrisma.return.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ operatorId: SESSION_OPERATOR_ID }),
        }),
      );
    });

    it('turns a return that lost the race into the already-returned error', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
      });
      // Both requests read a loan with no return; the unique loanId is what
      // stops the second one, and it must not surface as a server error.
      mockPrisma.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('unique constraint', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('propagates other database errors untouched', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
      });
      mockPrisma.$transaction.mockRejectedValue(new Error('connection lost'));

      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow('connection lost');
    });

    it('create sets returnDate and returnTime from the current server time, ignoring any client-supplied date', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-07-08T15:30:00.000Z'));
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: null,
      });
      mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
        Promise.all(ops),
      );
      mockPrisma.return.create.mockResolvedValue({ id: 1 });
      mockPrisma.copy.updateMany.mockResolvedValue({});

      await service.create({ loanId: 1 }, SESSION_OPERATOR_ID);

      expect(mockPrisma.return.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            returnDate: new Date('2026-07-08T15:30:00.000Z'),
            returnTime: new Date('2026-07-08T15:30:00.000Z'),
          }),
        }),
      );
      jest.useRealTimers();
    });

    it('should throw NotFoundException when loan does not exist', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when loan already returned', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({
        id: 1,
        copyId: 5,
        return: { id: 99 },
        copy: { status: CopyStatus.AVAILABLE },
      });
      await expect(
        service.create(createInput, SESSION_OPERATOR_ID),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when return not found', async () => {
      mockPrisma.return.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    beforeEach(() => {
      mockPrisma.$transaction.mockImplementation(
        (fn: (tx: unknown) => unknown) => fn(mockPrisma),
      );
      mockPrisma.return.findFirst.mockResolvedValue({
        id: 3,
        loanId: 1,
        loan: { id: 1, copyId: 5 },
      });
    });

    it('hard-deletes the return and sets the copy from AVAILABLE to BORROWED', async () => {
      mockPrisma.copy.updateMany.mockResolvedValue({ count: 1 });

      await expect(service.remove(3)).resolves.toBe(true);

      expect(mockPrisma.copy.updateMany).toHaveBeenCalledWith({
        where: { id: 5, deletedAt: null, status: CopyStatus.AVAILABLE },
        data: { status: CopyStatus.BORROWED },
      });
      expect(mockPrisma.return.delete).toHaveBeenCalledWith({
        where: { id: 3 },
      });
    });

    it('throws BadRequest and deletes nothing when the copy is not AVAILABLE', async () => {
      mockPrisma.copy.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.remove(3)).rejects.toThrow(BadRequestException);
      expect(mockPrisma.return.delete).not.toHaveBeenCalled();
    });

    it('throws NotFound for an unknown return', async () => {
      mockPrisma.return.findFirst.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
      expect(mockPrisma.return.delete).not.toHaveBeenCalled();
    });
  });
});
