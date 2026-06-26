import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreatePublicationInput,
  UpdatePublicationInput,
} from '../presentation/graphql/publication.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import {
  toPrismaSkipTake,
  toPaginatedResult,
} from '../../common/pagination/pagination.utils';

@Injectable()
export class PublicationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(pagination?: PaginationInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.publication.findMany({
        where: { deletedAt: null },
        include: {
          publicationType: true,
          authors: { include: { author: true } },
        },
        orderBy: { title: 'asc' },
        skip,
        take,
      }),
      this.prisma.publication.count({ where: { deletedAt: null } }),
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

  async create(input: CreatePublicationInput) {
    const { authors, ...data } = input;
    return this.prisma.publication.create({
      data: {
        ...data,
        authors: authors
          ? {
              create: authors.map(({ authorId, role }) => ({
                authorId,
                role,
              })),
            }
          : undefined,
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
}
