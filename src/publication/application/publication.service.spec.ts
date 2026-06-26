import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PublicationService } from './publication.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  publication: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

const mockPublication = {
  id: 1,
  title: 'Clean Code',
  publicationYear: 2008,
  isbn: '9780132350884',
  publicationType: { id: 1, description: 'Book' },
  authors: [],
};

describe('PublicationService', () => {
  let service: PublicationService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<PublicationService>(PublicationService);
  });

  it('findAll returns list of publications', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([mockPublication]);
    expect(await service.findAll()).toHaveLength(1);
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create persists a new publication', async () => {
    mockPrisma.publication.create.mockResolvedValue(mockPublication);
    const result = await service.create({
      title: 'Clean Code',
      publicationYear: 2008,
      publicationTypeId: 1,
    });
    expect(result.title).toBe('Clean Code');
  });

  it('create handles authors association', async () => {
    mockPrisma.publication.create.mockResolvedValue(mockPublication);
    await service.create({
      title: 'Book',
      publicationYear: 2020,
      publicationTypeId: 1,
      authors: [{ authorId: 5, role: undefined }],
    });
    expect(mockPrisma.publication.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          authors: expect.objectContaining({ create: expect.any(Array) }),
        }),
      }),
    );
  });

  it('remove soft-deletes the record', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(mockPublication);
    mockPrisma.publication.update.mockResolvedValue(mockPublication);
    expect(await service.remove(1)).toBe(true);
  });
});
