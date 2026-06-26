import { Module } from '@nestjs/common';
import { CopyService } from './application/copy.service';
import { CopyResolver } from './presentation/copy.resolver';

@Module({
  providers: [CopyService, CopyResolver],
})
export class CopyModule {}
