import { Module } from '@nestjs/common';
import { PublicationService } from './application/publication.service';
import { PublicationResolver } from './presentation/publication.resolver';

@Module({
  providers: [PublicationService, PublicationResolver],
})
export class PublicationModule {}
