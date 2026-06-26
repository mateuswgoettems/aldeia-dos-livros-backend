import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CreateReturnInput } from '../presentation/graphql/return.input';

@Injectable()
export class ReturnService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.return.findMany({
      where: { deletedAt: null },
      include: { operator: true, loan: true },
      orderBy: { returnDate: 'desc' },
    });
  }

  async findOne(id: number) {
    const ret = await this.prisma.return.findFirst({
      where: { id, deletedAt: null },
      include: { operator: true, loan: true },
    });
    if (!ret) throw new NotFoundException(`Return #${id} not found`);
    return ret;
  }

  async create(input: CreateReturnInput) {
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
    const returnDate = new Date(input.returnDate);

    const [ret] = await this.prisma.$transaction([
      this.prisma.return.create({
        data: {
          returnDate,
          returnTime: now,
          loanId: input.loanId,
          operatorId: input.operatorId,
        },
        include: { operator: true, loan: true },
      }),
      this.prisma.copy.update({
        where: { id: loan.copyId },
        data: { status: CopyStatus.AVAILABLE },
      }),
    ]);

    return ret;
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.return.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
