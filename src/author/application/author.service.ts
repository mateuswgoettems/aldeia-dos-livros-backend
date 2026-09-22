import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { Prisma } from '@prisma/client';
import {
  AuthorFilterInput,
  CreateAuthorInput,
  UpdateAuthorInput,
} from '../presentation/graphql/author.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import { toPrismaSkipTake } from '../../common/pagination/pagination.utils';

@Injectable()
export class AuthorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One page at a time: the author list grows with the collection, and
   * callers that need a particular author search for them by name.
   */
  findAll(pagination?: PaginationInput, filter?: AuthorFilterInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const where: Prisma.AuthorWhereInput = { deletedAt: null };

    if (filter?.name) {
      where.name = { contains: filter.name, mode: 'insensitive' };
    }

    return this.prisma.author.findMany({
      where,
      orderBy: { name: 'asc' },
      skip,
      take,
    });
  }

  async findOne(id: number) {
    const author = await this.prisma.author.findFirst({
      where: { id, deletedAt: null },
      include: { publications: { include: { publication: true } } },
    });
    if (!author) throw new NotFoundException(`Author #${id} not found`);
    return author;
  }

  create(input: CreateAuthorInput) {
    return this.prisma.author.create({ data: input });
  }

  async update(id: number, input: UpdateAuthorInput) {
    await this.findOne(id);
    return this.prisma.author.update({ where: { id }, data: input });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.author.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
