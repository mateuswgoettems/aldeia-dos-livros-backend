import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreateAuthorInput,
  UpdateAuthorInput,
} from '../presentation/graphql/author.input';

@Injectable()
export class AuthorService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.author.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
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
