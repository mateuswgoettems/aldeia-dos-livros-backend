import { Module } from '@nestjs/common';
import { LoanService } from './application/loan.service';
import { LoanResolver } from './presentation/loan.resolver';

@Module({
  providers: [LoanService, LoanResolver],
})
export class LoanModule {}
