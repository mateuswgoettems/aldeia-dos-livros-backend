import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreateCopyInput,
  UpdateCopyInput,
} from '../presentation/graphql/copy.input';

@Injectable()
export class CopyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Always scoped to one publication: the copies of a single title are a
   * handful of rows, while the whole table grows with the collection and this
   * query is public.
   */
  findAll(publicationId: number, status?: CopyStatus) {
    return this.prisma.copy.findMany({
      where: {
        deletedAt: null,
        publicationId,
        ...(status ? { status } : {}),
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
    if (input.status === CopyStatus.BORROWED) {
      throw new BadRequestException(
        'BORROWED is set by the loan flow and cannot be chosen',
      );
    }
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
    const copy = await this.findOne(id);
    if (input.status && input.status !== copy.status) {
      if (input.status === CopyStatus.BORROWED) {
        throw new BadRequestException(
          'BORROWED is set by the loan flow and cannot be chosen',
        );
      }
      const openLoan = await this.prisma.loan.findFirst({
        where: { copyId: id, deletedAt: null, return: { is: null } },
      });
      if (openLoan) {
        throw new BadRequestException(
          `Copy #${id} has an open loan; its status is managed by the loan/return flow`,
        );
      }
    }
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
