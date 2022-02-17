import { Module } from '@nestjs/common';
import { PublicacaoService } from './publicacao.service';
import { PublicacaoController } from './publicacao.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PublicacaoRepository } from './publicacao.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PublicacaoRepository])],
  controllers: [PublicacaoController],
  providers: [PublicacaoService],
})
export class PublicacaoModule {}
