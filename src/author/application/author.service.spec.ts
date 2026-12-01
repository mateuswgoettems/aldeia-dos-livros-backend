import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AuthorService } from './author.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  author: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

describe('AuthorService', () => {
  let service: AuthorService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<AuthorService>(AuthorService);
  });

  it('findAll returns one page of authors', async () => {
    mockPrisma.author.findMany.mockResolvedValue([
      { id: 1, name: 'J.K. Rowling' },
    ]);

    const result = await service.findAll();

    expect(result).toHaveLength(1);
    expect(mockPrisma.author.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20 }),
    );
  });

  it('findAll walks pages with skip and take', async () => {
    mockPrisma.author.findMany.mockResolvedValue([]);

    await service.findAll({ page: 3, limit: 10 });

    expect(mockPrisma.author.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
  });

  it('findAll searches by name, case-insensitively', async () => {
    mockPrisma.author.findMany.mockResolvedValue([]);

    await service.findAll(undefined, { name: 'rowling' });

    expect(mockPrisma.author.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          name: { contains: 'rowling', mode: 'insensitive' },
        }),
      }),
    );
  });

  it('findAll leaves the name filter out when none is given', async () => {
    mockPrisma.author.findMany.mockResolvedValue([]);

    await service.findAll(undefined, {});

    const call = mockPrisma.author.findMany.mock.calls.at(-1)![0] as {
      where: Record<string, unknown>;
    };
    expect(call.where.name).toBeUndefined();
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.author.findFirst.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create persists a new author', async () => {
    mockPrisma.author.create.mockResolvedValue({ id: 1, name: 'Tolkien' });
    const result = await service.create({ name: 'Tolkien' });
    expect(result.name).toBe('Tolkien');
  });

  it('remove soft-deletes the record', async () => {
    mockPrisma.author.findFirst.mockResolvedValue({ id: 1 });
    mockPrisma.author.update.mockResolvedValue({ id: 1 });
    expect(await service.remove(1)).toBe(true);
  });
});
