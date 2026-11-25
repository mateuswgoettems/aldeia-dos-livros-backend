import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaExceptionFilter } from './prisma-exception.filter';

const err = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('secret prisma text', {
    code,
    clientVersion: 'test',
    meta: { target: ['email'] },
  });

describe('PrismaExceptionFilter', () => {
  const filter = new PrismaExceptionFilter();

  it('maps P2002 to a generic ConflictException', () => {
    const result = filter.catch(err('P2002'));
    expect(result).toBeInstanceOf(ConflictException);
    expect(result.message).not.toContain('prisma');
  });

  it('maps other codes to a generic InternalServerErrorException', () => {
    const result = filter.catch(err('P2025'));
    expect(result).toBeInstanceOf(InternalServerErrorException);
    expect(result.message).not.toContain('prisma');
  });
});
