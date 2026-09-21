import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { CopyService } from './copy.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  copy: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    aggregate: jest.fn(),
  },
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
    mockPrisma.copy.aggregate.mockResolvedValue({ _max: { code: null } });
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
    mockPrisma.copy.aggregate.mockResolvedValue({ _max: { code: '00003' } });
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
    mockPrisma.copy.aggregate.mockResolvedValue({ _max: { code: null } });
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
});
