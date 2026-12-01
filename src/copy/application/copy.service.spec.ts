import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CopyStatus, Prisma } from '@prisma/client';
import { CopyService } from './copy.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  copy: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  $queryRaw: jest.fn(),
  loan: { findFirst: jest.fn() },
};

describe('CopyService', () => {
  let service: CopyService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CopyService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<CopyService>(CopyService);
  });

  it('findAll scopes to one publication, optionally filtered by status', async () => {
    mockPrisma.copy.findMany.mockResolvedValue([
      { id: 1, status: CopyStatus.AVAILABLE },
    ]);

    const result = await service.findAll(7, CopyStatus.AVAILABLE);

    expect(result).toHaveLength(1);
    expect(mockPrisma.copy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          publicationId: 7,
          status: CopyStatus.AVAILABLE,
        }),
      }),
    );
  });

  it('findAll still scopes to the publication when no status is given', async () => {
    mockPrisma.copy.findMany.mockResolvedValue([]);

    await service.findAll(7);

    expect(mockPrisma.copy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ publicationId: 7 }),
      }),
    );
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.copy.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create defaults status to AVAILABLE', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 1n }]);
    mockPrisma.copy.create.mockResolvedValue({
      id: 1,
      code: '00001',
      status: CopyStatus.AVAILABLE,
      publicationId: 1,
    });
    await service.create({ publicationId: 1 });
    expect(mockPrisma.copy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: CopyStatus.AVAILABLE }),
      }),
    );
  });

  it('create generates a padded sequential code', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 4n }]);
    mockPrisma.copy.create.mockResolvedValue({
      id: 4,
      code: '00004',
      status: CopyStatus.AVAILABLE,
      publicationId: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await service.create({ publicationId: 1 });

    expect(mockPrisma.copy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ code: '00004' }),
      }),
    );
  });

  it('create uses 00001 when no copies exist yet', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 1n }]);
    mockPrisma.copy.create.mockResolvedValue({
      id: 1,
      code: '00001',
      status: CopyStatus.AVAILABLE,
      publicationId: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await service.create({ publicationId: 1 });

    expect(mockPrisma.copy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ code: '00001' }),
      }),
    );
  });

  it('create does not produce 00NaN when the max code is a seed code', async () => {
    // seeded S-codes no longer matter: the code comes from the sequence
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 1n }]);
    mockPrisma.copy.create.mockResolvedValue({ id: 1 });

    await service.create({ publicationId: 1 });

    expect(mockPrisma.copy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: expect.not.stringContaining('NaN'),
        }),
      }),
    );
  });

  it('create keeps growing past 99999', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 123456n }]);
    mockPrisma.copy.create.mockResolvedValue({ id: 1 });
    await service.create({ publicationId: 1 });
    expect(mockPrisma.copy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ code: '123456' }),
      }),
    );
  });

  it('create retries once with a fresh sequence value on P2002', async () => {
    mockPrisma.$queryRaw
      .mockResolvedValueOnce([{ nextval: 5n }])
      .mockResolvedValueOnce([{ nextval: 6n }]);
    mockPrisma.copy.create
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('dup', {
          code: 'P2002',
          clientVersion: 'x',
        }),
      )
      .mockResolvedValueOnce({ id: 6, code: '00006' });

    await service.create({ publicationId: 1 });

    expect(mockPrisma.copy.create).toHaveBeenCalledTimes(2);
    expect(mockPrisma.copy.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ code: '00006' }),
      }),
    );
  });

  it('create rethrows a second P2002', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 5n }]);
    mockPrisma.copy.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    );
    await expect(service.create({ publicationId: 1 })).rejects.toThrow('dup');
    expect(mockPrisma.copy.create).toHaveBeenCalledTimes(2);
  });

  it('create rethrows other errors without retrying', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ nextval: 5n }]);
    mockPrisma.copy.create.mockRejectedValue(new Error('boom'));
    await expect(service.create({ publicationId: 1 })).rejects.toThrow('boom');
    expect(mockPrisma.copy.create).toHaveBeenCalledTimes(1);
  });

  it('create rejects BORROWED', async () => {
    await expect(
      service.create({ publicationId: 1, status: CopyStatus.BORROWED }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.copy.create).not.toHaveBeenCalled();
  });

  describe('update', () => {
    const existing = { id: 1, status: CopyStatus.BORROWED };

    beforeEach(() => {
      mockPrisma.copy.findFirst.mockResolvedValue(existing);
      mockPrisma.copy.update.mockResolvedValue({});
    });

    it('rejects a status change on a copy with an open loan', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue({ id: 9 });
      await expect(
        service.update(1, { status: CopyStatus.AVAILABLE }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.copy.update).not.toHaveBeenCalled();
    });

    it('rejects BORROWED', async () => {
      mockPrisma.copy.findFirst.mockResolvedValue({
        id: 1,
        status: CopyStatus.AVAILABLE,
      });
      await expect(
        service.update(1, { status: CopyStatus.BORROWED }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.copy.update).not.toHaveBeenCalled();
    });

    it('allows a status change without an open loan', async () => {
      mockPrisma.loan.findFirst.mockResolvedValue(null);
      await service.update(1, { status: CopyStatus.DAMAGED });
      expect(mockPrisma.copy.update).toHaveBeenCalled();
    });

    it('allows updates that leave the status alone', async () => {
      await service.update(1, { status: CopyStatus.BORROWED });
      await service.update(1, { publicationId: 2 });
      expect(mockPrisma.loan.findFirst).not.toHaveBeenCalled();
      expect(mockPrisma.copy.update).toHaveBeenCalledTimes(2);
    });
  });
});
