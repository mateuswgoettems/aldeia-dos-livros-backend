import { Module } from '@nestjs/common';
import { DevolucaoService } from './devolucao.service';
import { DevolucaoController } from './devolucao.controller';
import { DevolucaoRepository } from './devolucao.repository';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([DevolucaoRepository])],
  controllers: [DevolucaoController],
  providers: [DevolucaoService],
})
export class DevolucaoModule {}
