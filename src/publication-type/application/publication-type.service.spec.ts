import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PublicationTypeService } from './publication-type.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  publicationType: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

describe('PublicationTypeService', () => {
  let service: PublicationTypeService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicationTypeService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<PublicationTypeService>(PublicationTypeService);
  });

  it('findAll should return list of types', async () => {
    mockPrisma.publicationType.findMany.mockResolvedValue([
      { id: 1, description: 'Book' },
    ]);
    const result = await service.findAll();
    expect(result).toHaveLength(1);
  });

  it('findOne should throw NotFoundException when not found', async () => {
    mockPrisma.publicationType.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create should persist a new type', async () => {
    const dto = { description: 'Magazine' };
    mockPrisma.publicationType.create.mockResolvedValue({ id: 1, ...dto });
    const result = await service.create(dto);
    expect(result.description).toBe('Magazine');
  });

  it('remove should soft-delete the record', async () => {
    mockPrisma.publicationType.findFirst.mockResolvedValue({ id: 1 });
    mockPrisma.publicationType.update.mockResolvedValue({ id: 1 });
    const result = await service.remove(1);
    expect(result).toBe(true);
    expect(mockPrisma.publicationType.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });
});
