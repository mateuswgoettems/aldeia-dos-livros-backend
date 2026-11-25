import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { libraryToday } from './library-today';
import {
  CreateLoanInput,
  LoanFilterInput,
} from '../presentation/graphql/loan.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import {
  toPrismaSkipTake,
  toPaginatedResult,
} from '../../common/pagination/pagination.utils';

@Injectable()
export class LoanService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(pagination?: PaginationInput, filter?: LoanFilterInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const where: Prisma.LoanWhereInput = { deletedAt: null };

    if (filter?.status === 'ACTIVE') {
      where.return = null;
    }
    if (filter?.status === 'RETURNED') {
      where.return = { isNot: null };
    }
    if (filter?.userId !== undefined) {
      where.userId = filter.userId;
    }
    if (filter?.startDate || filter?.endDate) {
      where.loanDateTime = {};
      if (filter.startDate) where.loanDateTime.gte = filter.startDate;
      if (filter.endDate) where.loanDateTime.lte = filter.endDate;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.loan.findMany({
        where,
        include: {
          operator: true,
          copy: { include: { publication: true } },
          user: true,
          return: true,
        },
        orderBy: { loanDateTime: 'desc' },
        skip,
        take,
      }),
      this.prisma.loan.count({ where }),
    ]);
    return toPaginatedResult(items, total, pagination);
  }

  async findOne(id: number) {
    const loan = await this.prisma.loan.findFirst({
      where: { id, deletedAt: null },
      include: {
        operator: true,
        copy: { include: { publication: true } },
        user: true,
        return: true,
      },
    });
    if (!loan) throw new NotFoundException(`Loan #${id} not found`);
    return loan;
  }

  async create(input: CreateLoanInput, operatorId: number) {
    const user = await this.prisma.user.findFirst({
      where: { id: input.userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException(`User #${input.userId} not found`);
    if (!user.active) {
      throw new BadRequestException(
        `User #${input.userId} is revoked and cannot borrow`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Claiming the copy with a conditional update is what makes this safe:
      // reading the status first and updating after let two operators lending
      // the same copy at once both pass the check and both get a loan.
      const claimed = await tx.copy.updateMany({
        where: {
          id: input.copyId,
          deletedAt: null,
          status: CopyStatus.AVAILABLE,
        },
        data: { status: CopyStatus.BORROWED },
      });

      if (claimed.count === 0) {
        const copy = await tx.copy.findFirst({
          where: { id: input.copyId, deletedAt: null },
        });
        if (!copy) {
          throw new NotFoundException(`Copy #${input.copyId} not found`);
        }
        throw new BadRequestException(
          `Copy #${input.copyId} is not available (current status: ${copy.status})`,
        );
      }

      return tx.loan.create({
        data: {
          loanDateTime: new Date(),
          expectedReturnDate: new Date(input.expectedReturnDate),
          // From the session, never from the input: the record of who lent a
          // book is only worth keeping if the client cannot write it.
          operatorId,
          copyId: input.copyId,
          userId: input.userId,
        },
        include: {
          operator: true,
          copy: { include: { publication: true } },
          user: true,
        },
      });
    });
  }

  findOverdue() {
    return this.prisma.loan.findMany({
      where: {
        deletedAt: null,
        expectedReturnDate: { lt: libraryToday() },
        return: null,
      },
      include: {
        operator: true,
        copy: { include: { publication: true } },
        user: true,
        return: true,
      },
      orderBy: { expectedReturnDate: 'asc' },
    });
  }

  async findByUser(userId: number) {
    return this.prisma.loan.findMany({
      where: { userId, deletedAt: null },
      include: {
        operator: true,
        copy: { include: { publication: true } },
        user: true,
        return: true,
      },
      orderBy: { loanDateTime: 'desc' },
    });
  }

  async remove(id: number) {
    const loan = await this.findOne(id);
    if (!loan.return) {
      throw new BadRequestException(
        `Loan #${id} has not been returned and cannot be removed`,
      );
    }
    await this.prisma.loan.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
