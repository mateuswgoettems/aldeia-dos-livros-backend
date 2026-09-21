import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PublicationService } from './publication.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { StorageService } from '../../storage/storage.service';

const mockPrisma = {
  publication: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  copy: { groupBy: jest.fn() },
  $transaction: jest.fn(),
};

/** One row per (publication, status), the shape prisma groupBy returns. */
function givenCopies(
  rows: { publicationId: number; status: string; count: number }[],
) {
  mockPrisma.copy.groupBy.mockResolvedValue(
    rows.map(({ publicationId, status, count }) => ({
      publicationId,
      status,
      _count: { _all: count },
    })),
  );
}

const mockPublication = {
  id: 1,
  title: 'Clean Code',
  publicationYear: 2008,
  isbn: '9780132350884',
  publicationType: { id: 1, description: 'Book' },
  authors: [],
};

const mockStorageService = {
  generatePresignedPutUrl: jest.fn(),
  deleteObject: jest.fn(),
  extractKeyFromUrl: jest.fn(),
  buildPublicUrl: jest.fn(),
};

describe('PublicationService', () => {
  let service: PublicationService;
  let prisma: typeof mockPrisma;
  let storageService: typeof mockStorageService;

  beforeEach(async () => {
    jest.clearAllMocks();
    givenCopies([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicationService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorageService },
      ],
    }).compile();
    service = module.get<PublicationService>(PublicationService);
    prisma = module.get(PrismaService);
    storageService = module.get(StorageService);
  });

  it('findAll returns list of publications', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([mockPublication]);
    mockPrisma.publication.count.mockResolvedValue(1);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    const result = await service.findAll();
    expect(result.items).toHaveLength(1);
  });

  it('returns paginated result with correct totalPages', async () => {
    const fakePublications = [{ id: 1, title: 'A', deletedAt: null }];
    mockPrisma.publication.findMany = jest
      .fn()
      .mockResolvedValue(fakePublications);
    mockPrisma.publication.count = jest.fn().mockResolvedValue(25);
    mockPrisma.$transaction = jest
      .fn()
      .mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));

    const result = await service.findAll({ page: 1, limit: 10 });

    expect(result.total).toBe(25);
    expect(result.totalPages).toBe(3);
    expect(result.items).toHaveLength(1);
  });

  it('findAll filters to publications with an available copy when onlyWithAvailableCopy is true', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([mockPublication]);
    mockPrisma.publication.count.mockResolvedValue(1);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );

    await service.findAll(undefined, { onlyWithAvailableCopy: true });

    expect(mockPrisma.publication.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          copies: { some: { status: 'AVAILABLE', deletedAt: null } },
        }),
      }),
    );
  });

  it('findAll counts the copies of the whole page in one query', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([
      { ...mockPublication, id: 1 },
      { ...mockPublication, id: 2 },
    ]);
    mockPrisma.publication.count.mockResolvedValue(2);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    givenCopies([
      { publicationId: 1, status: 'AVAILABLE', count: 2 },
      { publicationId: 1, status: 'BORROWED', count: 1 },
      { publicationId: 2, status: 'DAMAGED', count: 1 },
    ]);

    const result = await service.findAll();

    // One grouped query for the page, not one per publication.
    expect(mockPrisma.copy.groupBy).toHaveBeenCalledTimes(1);
    expect(result.items[0]).toMatchObject({
      id: 1,
      totalCopies: 3,
      availableCopies: 2,
    });
    expect(result.items[1]).toMatchObject({
      id: 2,
      totalCopies: 1,
      availableCopies: 0,
    });
  });

  it('findAll reports zero for a publication with no copies', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([mockPublication]);
    mockPrisma.publication.count.mockResolvedValue(1);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );

    const result = await service.findAll();

    expect(result.items[0]).toMatchObject({
      totalCopies: 0,
      availableCopies: 0,
    });
  });

  it('findAll skips the count query when the page is empty', async () => {
    mockPrisma.publication.findMany.mockResolvedValue([]);
    mockPrisma.publication.count.mockResolvedValue(0);
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );

    await service.findAll();

    expect(mockPrisma.copy.groupBy).not.toHaveBeenCalled();
  });

  it('findOne counts copies too, ignoring soft-deleted ones', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(mockPublication);
    givenCopies([{ publicationId: 1, status: 'AVAILABLE', count: 4 }]);

    const result = await service.findOne(1);

    expect(result).toMatchObject({ totalCopies: 4, availableCopies: 4 });
    expect(mockPrisma.copy.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null }),
      }),
    );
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
      authors: [{ authorId: 1, role: undefined }],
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

  it('create throws BadRequestException when authors is empty', async () => {
    await expect(
      service.create({
        title: 'No Author Book',
        publicationYear: 2020,
        publicationTypeId: 1,
        authors: [],
      } as never),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.publication.create).not.toHaveBeenCalled();
  });

  it('create throws BadRequestException when authors is undefined', async () => {
    await expect(
      service.create({
        title: 'No Author Book',
        publicationYear: 2020,
        publicationTypeId: 1,
      } as never),
    ).rejects.toThrow(BadRequestException);
  });

  it('update throws BadRequestException when authors would become empty', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(mockPublication);
    await expect(service.update(1, { authors: [] } as never)).rejects.toThrow(
      BadRequestException,
    );
    expect(mockPrisma.publication.update).not.toHaveBeenCalled();
  });

  it('update allows omitting authors entirely (no change to existing authors)', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(mockPublication);
    mockPrisma.publication.update.mockResolvedValue(mockPublication);
    await expect(
      service.update(1, { title: 'New Title' }),
    ).resolves.toBeDefined();
  });

  it('remove soft-deletes the record', async () => {
    mockPrisma.publication.findFirst.mockResolvedValue(mockPublication);
    mockPrisma.publication.update.mockResolvedValue(mockPublication);
    expect(await service.remove(1)).toBe(true);
  });

  describe('generateCoverUploadUrl', () => {
    it('returns a presigned URL and deletes old cover if present', async () => {
      const pub = {
        id: 1,
        coverUrl: 'http://example.com/covers/1-old.jpg',
        deletedAt: null,
      };
      prisma.publication.findFirst = jest.fn().mockResolvedValue(pub);
      storageService.extractKeyFromUrl = jest
        .fn()
        .mockReturnValue('covers/1-old.jpg');
      storageService.deleteObject = jest.fn().mockResolvedValue(undefined);
      storageService.generatePresignedPutUrl = jest
        .fn()
        .mockResolvedValue('https://signed-url');

      const url = await service.generateCoverUploadUrl(1, 'image/jpeg');

      expect(storageService.deleteObject).toHaveBeenCalledWith(
        'covers/1-old.jpg',
      );
      expect(url).toBe('https://signed-url');
    });

    it('skips delete when publication has no existing cover', async () => {
      const pub = { id: 2, coverUrl: null, deletedAt: null };
      prisma.publication.findFirst = jest.fn().mockResolvedValue(pub);
      storageService.deleteObject = jest.fn();
      storageService.generatePresignedPutUrl = jest
        .fn()
        .mockResolvedValue('https://signed-url');

      await service.generateCoverUploadUrl(2, 'image/png');

      expect(storageService.deleteObject).not.toHaveBeenCalled();
    });
  });

  describe('removePublicationCover', () => {
    it('deletes S3 object and clears coverUrl in DB', async () => {
      const pub = {
        id: 1,
        coverUrl: 'http://example.com/covers/1-ts.jpg',
        deletedAt: null,
      };
      prisma.publication.findFirst = jest.fn().mockResolvedValue(pub);
      storageService.extractKeyFromUrl = jest
        .fn()
        .mockReturnValue('covers/1-ts.jpg');
      storageService.deleteObject = jest.fn().mockResolvedValue(undefined);
      prisma.publication.update = jest
        .fn()
        .mockResolvedValue({ ...pub, coverUrl: null });

      await service.removePublicationCover(1);

      expect(storageService.deleteObject).toHaveBeenCalledWith(
        'covers/1-ts.jpg',
      );
      expect(prisma.publication.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { coverUrl: null } }),
      );
    });

    it('throws NotFoundException if publication has no cover', async () => {
      const pub = { id: 3, coverUrl: null, deletedAt: null };
      prisma.publication.findFirst = jest.fn().mockResolvedValue(pub);

      await expect(service.removePublicationCover(3)).rejects.toThrow(
        'no cover',
      );
    });
  });
});
