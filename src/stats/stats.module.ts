import { Module } from '@nestjs/common';
import { StatsService } from './application/stats.service';
import { StatsResolver } from './presentation/stats.resolver';

@Module({
  providers: [StatsService, StatsResolver],
})
export class StatsModule {}
