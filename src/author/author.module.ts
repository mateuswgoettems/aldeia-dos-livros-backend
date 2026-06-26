import { Module } from '@nestjs/common';
import { AuthorService } from './application/author.service';
import { AuthorResolver } from './presentation/author.resolver';

@Module({
  providers: [AuthorService, AuthorResolver],
})
export class AuthorModule {}
