import { Copy, Loan, Operator, Return, User } from '@prisma/client';
import { LoanObject } from './loan.type';
import { libraryToday } from '../../application/library-today';
import { toOperatorObject } from '../../../operator/presentation/graphql/operator.mapper';
import { toCopyObject } from '../../../copy/presentation/graphql/copy.mapper';
import { toUserObject } from '../../../user/presentation/graphql/user.mapper';

/**
 * Loan as returned by the service queries: scalar columns plus any `include`d
 * relations. Nested user/operator are mapped through their own mappers so the
 * credential-stripping rule is enforced transitively.
 */
export type LoanWithRelations = Loan & {
  operator?: Operator | null;
  copy?: Copy | null;
  user?: User | null;
  return?: Return | null;
};

export function toLoanObject(entity: LoanWithRelations): LoanObject {
  return {
    id: entity.id,
    loanDateTime: entity.loanDateTime,
    expectedReturnDate: entity.expectedReturnDate,
    returnDate: entity.return?.returnDate ?? undefined,
    operatorId: entity.operatorId,
    copyId: entity.copyId,
    userId: entity.userId,
    operator: entity.operator ? toOperatorObject(entity.operator) : undefined,
    copy: entity.copy ? toCopyObject(entity.copy) : undefined,
    user: entity.user ? toUserObject(entity.user) : undefined,
    isOverdue:
      entity.return == null && entity.expectedReturnDate < libraryToday(),
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
