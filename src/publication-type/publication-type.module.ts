import { Module } from '@nestjs/common';
import { PublicationTypeService } from './application/publication-type.service';
import { PublicationTypeResolver } from './presentation/publication-type.resolver';

@Module({
  providers: [PublicationTypeService, PublicationTypeResolver],
})
export class PublicationTypeModule {}
