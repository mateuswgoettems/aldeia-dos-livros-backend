import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from '@node-rs/bcrypt';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreateOperatorInput,
  UpdateOperatorInput,
} from '../presentation/graphql/operator.input';

@Injectable()
export class OperatorService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.operator.findMany({
      where: { deletedAt: null },
      orderBy: { fullName: 'asc' },
    });
  }

  async findOne(id: number) {
    const op = await this.prisma.operator.findFirst({
      where: { id, deletedAt: null },
    });
    if (!op) throw new NotFoundException(`Operator #${id} not found`);
    return op;
  }

  async create(input: CreateOperatorInput) {
    const { password, ...data } = input;

    const exists = await this.prisma.operator.findFirst({
      where: {
        OR: [{ email: data.email }, { username: data.username }],
        deletedAt: null,
      },
    });
    if (exists) throw new ConflictException('Email or username already in use');
    await this.assertEmailFreeOfUsers(data.email);

    const passwordHash = await hash(password, 10);
    const salt = passwordHash.substring(0, 29);

    return this.prisma.operator.create({
      data: { ...data, passwordHash, salt },
    });
  }

  async update(id: number, input: UpdateOperatorInput) {
    await this.findOne(id);
    const { password, ...data } = input;

    if (data.email) {
      await this.assertEmailFreeOfUsers(data.email);
      const taken = await this.prisma.operator.findFirst({
        where: { email: data.email, deletedAt: null, id: { not: id } },
      });
      if (taken)
        throw new ConflictException('Email or username already in use');
    }

    const updateData: Prisma.OperatorUpdateInput = { ...data };
    if (password) {
      const passwordHash = await hash(password, 10);
      updateData.passwordHash = passwordHash;
      updateData.salt = passwordHash.substring(0, 29);
      // Same rule as for users: a reset password revokes the sessions the old
      // one opened.
      updateData.tokenVersion = { increment: 1 };
    }

    return this.prisma.operator.update({ where: { id }, data: updateData });
  }

  private async assertEmailFreeOfUsers(email: string) {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (user) throw new ConflictException('Email or username already in use');
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.operator.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
