import { Module } from '@nestjs/common';
import { OperatorService } from './application/operator.service';
import { OperatorResolver } from './presentation/operator.resolver';

@Module({
  providers: [OperatorService, OperatorResolver],
})
export class OperatorModule {}
