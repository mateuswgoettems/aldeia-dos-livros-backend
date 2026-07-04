import { Query, Resolver } from '@nestjs/graphql';
import { StatsService } from '../application/stats.service';
import { LibraryStatsObject } from './graphql/stats.type';

@Resolver(() => LibraryStatsObject)
export class StatsResolver {
  constructor(private readonly service: StatsService) {}

  @Query(() => LibraryStatsObject)
  libraryStats(): Promise<LibraryStatsObject> {
    return this.service.get();
  }
}
