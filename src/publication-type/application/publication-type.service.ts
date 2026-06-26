import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CreatePublicationTypeInput } from '../presentation/graphql/publication-type.input';
import { UpdatePublicationTypeInput } from '../presentation/graphql/publication-type.input';

@Injectable()
export class PublicationTypeService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.publicationType.findMany({
      where: { deletedAt: null },
      orderBy: { description: 'asc' },
    });
  }

  async findOne(id: number) {
    const type = await this.prisma.publicationType.findFirst({
      where: { id, deletedAt: null },
    });
    if (!type) throw new NotFoundException(`PublicationType #${id} not found`);
    return type;
  }

  create(input: CreatePublicationTypeInput) {
    return this.prisma.publicationType.create({ data: input });
  }

  async update(id: number, input: UpdatePublicationTypeInput) {
    await this.findOne(id);
    return this.prisma.publicationType.update({ where: { id }, data: input });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.publicationType.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}
