import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from '@node-rs/bcrypt';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CreateUserInput,
  UserFilterInput,
  UpdateUserInput,
} from '../presentation/graphql/user.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import {
  toPrismaSkipTake,
  toPaginatedResult,
} from '../../common/pagination/pagination.utils';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(pagination?: PaginationInput, filter?: UserFilterInput) {
    const { skip, take } = toPrismaSkipTake(pagination);
    const where: Prisma.UserWhereInput = { deletedAt: null };
    if (filter?.active != null) where.active = filter.active;
    const search = filter?.search?.trim();
    if (search) {
      where.OR = ['fullName', 'email', 'username', 'cpf', 'matricula'].map(
        (f) => ({ [f]: { contains: search, mode: 'insensitive' } }),
      );
    }
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { fullName: 'asc' },
        skip,
        take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return toPaginatedResult(items, total, pagination);
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  async create(input: CreateUserInput) {
    const { password, mustChangePassword, ...data } = input;

    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email },
          { cpf: data.cpf },
          { username: data.username },
        ],
        deletedAt: null,
      },
    });
    if (exists)
      throw new ConflictException('Email, CPF or username already in use');
    await this.assertEmailFreeOfOperators(data.email);

    const passwordHash = await hash(password, 10);
    const salt = passwordHash.substring(0, 29);

    return this.prisma.user.create({
      data: {
        ...data,
        role: data.role ?? UserRole.STUDENT,
        mustChangePassword: mustChangePassword ?? false,
        passwordHash,
        salt,
      },
    });
  }

  async update(id: number, input: UpdateUserInput) {
    await this.findOne(id);
    const { password, ...data } = input;

    if (data.email) {
      await this.assertEmailFreeOfOperators(data.email);
      const taken = await this.prisma.user.findFirst({
        where: { email: data.email, deletedAt: null, id: { not: id } },
      });
      if (taken)
        throw new ConflictException('Email, CPF or username already in use');
    }

    const updateData: Prisma.UserUpdateInput = { ...data };
    if (password) {
      const passwordHash = await hash(password, 10);
      updateData.passwordHash = passwordHash;
      updateData.salt = passwordHash.substring(0, 29);
      // An operator resets a password precisely when the old one should stop
      // working, so the sessions it opened have to go with it.
      updateData.tokenVersion = { increment: 1 };
    }

    return this.prisma.user.update({ where: { id }, data: updateData });
  }

  // Login looks in `user` first, so an email shared with an operator locks them out.
  private async assertEmailFreeOfOperators(email: string) {
    const operator = await this.prisma.operator.findFirst({
      where: { email, deletedAt: null },
    });
    if (operator)
      throw new ConflictException('Email, CPF or username already in use');
  }

  async setActive(id: number, active: boolean) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data: {
        active,
        // Deactivating revokes issued tokens so they stay dead after reactivation.
        ...(active ? {} : { tokenVersion: { increment: 1 } }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    const openLoan = await this.prisma.loan.findFirst({
      where: { userId: id, deletedAt: null, return: null },
    });
    if (openLoan) {
      throw new ConflictException(
        `User #${id} has open loans; register the return first`,
      );
    }

    await this.prisma.user.update({
      where: { id },
      // Placeholders keep the unique columns free for re-registration and drop personal data (LGPD).
      data: {
        deletedAt: new Date(),
        cpf: `del-${id}`,
        username: `deleted_${id}`,
        email: `deleted-${id}@anonymized.invalid`,
        fullName: 'Removed user',
        active: false,
        phone: null,
        streetAddress: null,
        addressNumber: null,
        neighborhood: null,
        uf: null,
        profession: null,
        gender: null,
        confirmationToken: null,
        recoverToken: null,
        tokenVersion: { increment: 1 },
      },
    });
    return true;
  }
}
