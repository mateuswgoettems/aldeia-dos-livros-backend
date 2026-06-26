import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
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

    const salt = await bcrypt.genSalt();
    const passwordHash = await bcrypt.hash(password, salt);

    return this.prisma.operator.create({
      data: { ...data, passwordHash, salt },
    });
  }

  async update(id: number, input: UpdateOperatorInput) {
    await this.findOne(id);
    const { password, ...data } = input;

    const updateData: Prisma.OperatorUpdateInput = { ...data };
    if (password) {
      const salt = await bcrypt.genSalt();
      updateData.passwordHash = await bcrypt.hash(password, salt);
      updateData.salt = salt;
    }

    return this.prisma.operator.update({ where: { id }, data: updateData });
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
