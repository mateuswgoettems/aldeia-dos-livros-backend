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

  it('findAll returns copies, optionally filtered by status', async () => {
    mockPrisma.copy.findMany.mockResolvedValue([
      { id: 1, status: CopyStatus.AVAILABLE },
    ]);
    const result = await service.findAll(CopyStatus.AVAILABLE);
    expect(result).toHaveLength(1);
    expect(mockPrisma.copy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: CopyStatus.AVAILABLE }),
      }),
    );
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.copy.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create defaults status to AVAILABLE', async () => {
    mockPrisma.copy.create.mockResolvedValue({
      id: 1,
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
});
