import { Module } from '@nestjs/common';
import { OperadorService } from './operador.service';
import { OperadorController } from './operador.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OperadorRepository } from './operador.repository';

@Module({
  imports: [TypeOrmModule.forFeature([OperadorRepository])],
  controllers: [OperadorController],
  providers: [OperadorService],
})
export class OperadorModule {}
