import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const [publications, copies, activeReaders] = await Promise.all([
      this.prisma.publication.count({ where: { deletedAt: null } }),
      this.prisma.copy.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, active: true } }),
    ]);

    return { publications, copies, activeReaders };
  }
}
