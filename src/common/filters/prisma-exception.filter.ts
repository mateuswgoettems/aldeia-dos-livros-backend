import {
  Catch,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { GqlExceptionFilter } from '@nestjs/graphql';
import { Prisma } from '@prisma/client';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements GqlExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError) {
    // Same message as UserService.create, so soft-deleted rows are not revealed.
    if (exception.code === 'P2002') {
      return new ConflictException('Email, CPF or username already in use');
    }
    this.logger.error(exception.message, exception.stack);
    return new InternalServerErrorException();
  }
}
