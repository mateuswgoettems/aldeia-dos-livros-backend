import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreatePublicationInput,
  PublicationFilterInput,
  UpdatePublicationInput,
} from '../presentation/graphql/publication.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import {
  toPrismaSkipTake,
  toPaginatedResult,
} from '../../common/pagination/pagination.utils';
import { StorageService } from '../../storage/storage.service';

@Injectable()
export class PublicationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async findAll(pagination?: PaginationInput, filter?: PublicationFilterInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const where: Prisma.PublicationWhereInput = { deletedAt: null };

    if (filter?.title) {
      where.title = { contains: filter.title, mode: 'insensitive' };
    }
    if (filter?.isbn) {
      where.isbn = { contains: filter.isbn, mode: 'insensitive' };
    }
    if (filter?.publicationTypeId !== undefined) {
      where.publicationTypeId = filter.publicationTypeId;
    }
    if (filter?.onlyWithAvailableCopy) {
      where.copies = {
        some: { status: CopyStatus.AVAILABLE, deletedAt: null },
      };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.publication.findMany({
        where,
        include: {
          publicationType: true,
          authors: { include: { author: true } },
        },
        orderBy: { title: 'asc' },
        skip,
        take,
      }),
      this.prisma.publication.count({ where }),
    ]);
    return toPaginatedResult(items, total, pagination);
  }

  async findOne(id: number) {
    const pub = await this.prisma.publication.findFirst({
      where: { id, deletedAt: null },
      include: {
        publicationType: true,
        authors: { include: { author: true } },
        copies: { where: { deletedAt: null } },
      },
    });
    if (!pub) throw new NotFoundException(`Publication #${id} not found`);
    return pub;
  }

  private assertHasAuthors(authors: { authorId: number }[] | undefined) {
    if (!authors || authors.length === 0) {
      throw new BadRequestException('At least one author is required');
    }
  }

  async create(input: CreatePublicationInput) {
    const { authors, ...data } = input;
    this.assertHasAuthors(authors);
    return this.prisma.publication.create({
      data: {
        ...data,
        authors: {
          create: authors!.map(({ authorId, role }) => ({
            authorId,
            role,
          })),
        },
      },
      include: {
        publicationType: true,
        authors: { include: { author: true } },
      },
    });
  }

  async update(id: number, input: UpdatePublicationInput) {
    await this.findOne(id);
    const { authors, ...data } = input;

    if (authors !== undefined) {
      this.assertHasAuthors(authors);
    }

    return this.prisma.publication.update({
      where: { id },
      data: {
        ...data,
        authors: authors
          ? {
              deleteMany: {},
              create: authors.map(({ authorId, role }) => ({ authorId, role })),
            }
          : undefined,
      },
      include: {
        publicationType: true,
        authors: { include: { author: true } },
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.publication.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }

  async generateCoverUploadUrl(
    publicationId: number,
    contentType: string,
  ): Promise<string> {
    const ALLOWED_CONTENT_TYPES: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };

    const ext = ALLOWED_CONTENT_TYPES[contentType];
    if (!ext) {
      throw new BadRequestException(
        `Unsupported content type "${contentType}". Allowed: ${Object.keys(ALLOWED_CONTENT_TYPES).join(', ')}`,
      );
    }

    const pub = await this.findOne(publicationId);

    if (pub.coverUrl) {
      const oldKey = this.storage.extractKeyFromUrl(pub.coverUrl);
      await this.storage.deleteObject(oldKey);
    }

    const key = `covers/${publicationId}-${Date.now()}.${ext}`;
    return this.storage.generatePresignedPutUrl(key, contentType);
  }

  async removePublicationCover(publicationId: number) {
    const pub = await this.findOne(publicationId);

    if (!pub.coverUrl) {
      throw new NotFoundException(`Publication #${publicationId} has no cover`);
    }

    const key = this.storage.extractKeyFromUrl(pub.coverUrl);
    await this.storage.deleteObject(key);

    return this.prisma.publication.update({
      where: { id: publicationId },
      data: { coverUrl: null },
      include: {
        publicationType: true,
        authors: { include: { author: true } },
      },
    });
  }
}
