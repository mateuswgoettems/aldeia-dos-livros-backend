import { Test, TestingModule } from '@nestjs/testing';
import { CopyStatus } from '@prisma/client';
import { StatsService } from './stats.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const mockPrisma = {
  publication: { count: jest.fn() },
  copy: { count: jest.fn() },
  user: { count: jest.fn() },
};

describe('StatsService', () => {
  let service: StatsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StatsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<StatsService>(StatsService);
  });

  it('aggregates catalog and reader counts', async () => {
    mockPrisma.publication.count.mockResolvedValue(8);
    mockPrisma.copy.count.mockResolvedValueOnce(19).mockResolvedValueOnce(12);
    mockPrisma.user.count.mockResolvedValue(3);

    const result = await service.get();

    expect(result).toEqual({
      publications: 8,
      copies: 19,
      availableCopies: 12,
      activeReaders: 3,
    });
  });

  it('counts available copies with a query instead of reading the rows', async () => {
    mockPrisma.publication.count.mockResolvedValue(0);
    mockPrisma.copy.count.mockResolvedValue(0);
    mockPrisma.user.count.mockResolvedValue(0);

    await service.get();

    expect(mockPrisma.copy.count).toHaveBeenCalledWith({
      where: { deletedAt: null, status: CopyStatus.AVAILABLE },
    });
  });

  it('excludes soft-deleted rows and inactive readers', async () => {
    mockPrisma.publication.count.mockResolvedValue(0);
    mockPrisma.copy.count.mockResolvedValue(0);
    mockPrisma.user.count.mockResolvedValue(0);

    await service.get();

    expect(mockPrisma.publication.count).toHaveBeenCalledWith({
      where: { deletedAt: null },
    });
    expect(mockPrisma.copy.count).toHaveBeenCalledWith({
      where: { deletedAt: null },
    });
    expect(mockPrisma.user.count).toHaveBeenCalledWith({
      where: { deletedAt: null, active: true },
    });
  });
});
