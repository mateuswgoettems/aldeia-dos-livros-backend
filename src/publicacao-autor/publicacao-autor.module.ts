import { Module } from '@nestjs/common';
import { PublicacaoAutorService } from './publicacao-autor.service';
import { PublicacaoAutorController } from './publicacao-autor.controller';

@Module({
  controllers: [PublicacaoAutorController],
  providers: [PublicacaoAutorService]
})
export class PublicacaoAutorModule {}
