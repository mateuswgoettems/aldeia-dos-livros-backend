import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CreateReturnInput } from '../presentation/graphql/return.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import {
  toPrismaSkipTake,
  toPaginatedResult,
} from '../../common/pagination/pagination.utils';

@Injectable()
export class ReturnService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Paginated: returns are history, so this list only ever grows.
   */
  async findAll(pagination?: PaginationInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const where = { deletedAt: null };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.return.findMany({
        where,
        include: { operator: true, loan: true },
        orderBy: { returnDate: 'desc' },
        skip,
        take,
      }),
      this.prisma.return.count({ where }),
    ]);
    return toPaginatedResult(items, total, pagination);
  }

  async findOne(id: number) {
    const ret = await this.prisma.return.findFirst({
      where: { id, deletedAt: null },
      include: { operator: true, loan: true },
    });
    if (!ret) throw new NotFoundException(`Return #${id} not found`);
    return ret;
  }

  async create(input: CreateReturnInput, operatorId: number) {
    const loan = await this.prisma.loan.findFirst({
      where: { id: input.loanId, deletedAt: null },
      include: { return: true, copy: true },
    });
    if (!loan) throw new NotFoundException(`Loan #${input.loanId} not found`);
    if (loan.return) {
      throw new BadRequestException(
        `Loan #${input.loanId} has already been returned`,
      );
    }

    const now = new Date();

    try {
      const [ret] = await this.prisma.$transaction([
        this.prisma.return.create({
          data: {
            returnDate: now,
            returnTime: now,
            loanId: input.loanId,
            // From the session, never from the input: the record of who took a
            // book back is only worth keeping if the client cannot write it.
            operatorId,
          },
          include: { operator: true, loan: true },
        }),
        // Only BORROWED goes back to AVAILABLE: a copy marked DAMAGED or
        // MAINTENANCE must not return to circulation.
        this.prisma.copy.updateMany({
          where: { id: loan.copyId, status: CopyStatus.BORROWED },
          data: { status: CopyStatus.AVAILABLE },
        }),
      ]);

      return ret;
    } catch (err) {
      // Two returns registered at the same instant both read a loan with no
      // return; the unique loanId stops the second one, and it should read as
      // an already-returned loan rather than a server error.
      const isDuplicateReturn =
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002';
      if (!isDuplicateReturn) throw err;
      throw new BadRequestException(
        `Loan #${input.loanId} has already been returned`,
      );
    }
  }

  async remove(id: number) {
    const { loan } = await this.findOne(id);
    await this.prisma.$transaction(async (tx) => {
      // Reopening the loan is only safe while the copy is still free: if it was
      // lent again or marked lost/damaged, two active loans or a bad status follow.
      const claimed = await tx.copy.updateMany({
        where: {
          id: loan.copyId,
          deletedAt: null,
          status: CopyStatus.AVAILABLE,
        },
        data: { status: CopyStatus.BORROWED },
      });
      if (claimed.count === 0) {
        throw new BadRequestException(
          `Copy #${loan.copyId} is no longer available (lent again or status changed); cannot undo return #${id}`,
        );
      }
      await tx.return.delete({ where: { id } });
    });
    return true;
  }
}
