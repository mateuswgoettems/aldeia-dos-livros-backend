import { Module } from '@nestjs/common';
import { PublicacaoService } from './publicacao.service';
import { PublicacaoController } from './publicacao.controller';

@Module({
  controllers: [PublicacaoController],
  providers: [PublicacaoService]
})
export class PublicacaoModule {}
