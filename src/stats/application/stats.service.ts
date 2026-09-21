import { Injectable } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const [publications, copies, availableCopies, activeReaders] =
      await Promise.all([
        this.prisma.publication.count({ where: { deletedAt: null } }),
        this.prisma.copy.count({ where: { deletedAt: null } }),
        // Counted here so the operator dashboard stops reading every copy row
        // to work this out in the browser.
        this.prisma.copy.count({
          where: { deletedAt: null, status: CopyStatus.AVAILABLE },
        }),
        this.prisma.user.count({ where: { deletedAt: null, active: true } }),
      ]);

    return { publications, copies, availableCopies, activeReaders };
  }
}
