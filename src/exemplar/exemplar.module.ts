import { Module } from '@nestjs/common';
import { ExemplarService } from './exemplar.service';
import { ExemplarController } from './exemplar.controller';

@Module({
  controllers: [ExemplarController],
  providers: [ExemplarService]
})
export class ExemplarModule {}
