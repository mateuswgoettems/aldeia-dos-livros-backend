import { Module } from '@nestjs/common';
import { TipoPublicacaoService } from './tipo-publicacao.service';
import { TipoPublicacaoController } from './tipo-publicacao.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoPublicacaoRepository } from './tipo-publicacao.repository';

@Module({
  imports: [TypeOrmModule.forFeature([TipoPublicacaoRepository])],
  controllers: [TipoPublicacaoController],
  providers: [TipoPublicacaoService],
})
export class TipoPublicacaoModule {}
