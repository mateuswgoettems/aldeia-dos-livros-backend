import { Module } from '@nestjs/common';
import { UserService } from './application/user.service';
import { UserResolver } from './presentation/user.resolver';

@Module({
  providers: [UserService, UserResolver],
  exports: [UserService],
})
export class UserModule {}
