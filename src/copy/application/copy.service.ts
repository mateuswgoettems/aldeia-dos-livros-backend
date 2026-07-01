import { Injectable, NotFoundException } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreateCopyInput,
  UpdateCopyInput,
} from '../presentation/graphql/copy.input';

@Injectable()
export class CopyService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status?: CopyStatus, publicationId?: number) {
    return this.prisma.copy.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status } : {}),
        ...(publicationId ? { publicationId } : {}),
      },
      include: { publication: true },
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const copy = await this.prisma.copy.findFirst({
      where: { id, deletedAt: null },
      include: { publication: true },
    });
    if (!copy) throw new NotFoundException(`Copy #${id} not found`);
    return copy;
  }

  async create(input: CreateCopyInput) {
    const agg = await this.prisma.copy.aggregate({ _max: { code: true } });
    const maxCode = agg._max.code;
    const next = maxCode ? parseInt(maxCode, 10) + 1 : 1;
    const code = next.toString().padStart(5, '0');

    return this.prisma.copy.create({
      data: { ...input, code, status: input.status ?? CopyStatus.AVAILABLE },
      include: { publication: true },
    });
  }

  async update(id: number, input: UpdateCopyInput) {
    await this.findOne(id);
    return this.prisma.copy.update({
      where: { id },
      data: input,
      include: { publication: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.copy.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
