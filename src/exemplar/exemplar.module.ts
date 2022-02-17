import { Module } from '@nestjs/common';
import { ExemplarService } from './exemplar.service';
import { ExemplarController } from './exemplar.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExemplarRepository } from './exemplar.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ExemplarRepository])],
  controllers: [ExemplarController],
  providers: [ExemplarService],
})
export class ExemplarModule {}
