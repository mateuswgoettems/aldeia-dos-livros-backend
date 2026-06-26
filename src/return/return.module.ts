import { Module } from '@nestjs/common';
import { ReturnService } from './application/return.service';
import { ReturnResolver } from './presentation/return.resolver';

@Module({
  providers: [ReturnService, ReturnResolver],
})
export class ReturnModule {}
