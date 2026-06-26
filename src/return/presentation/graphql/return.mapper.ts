import { Loan, Operator, Return } from '@prisma/client';
import { ReturnObject } from './return.type';
import { toOperatorObject } from '../../../operator/presentation/graphql/operator.mapper';
import { toLoanObject } from '../../../loan/presentation/graphql/loan.mapper';

/**
 * Return as returned by the service queries: scalar columns plus any `include`d
 * relations. The nested loan is mapped through the loan mapper (relations there
 * are optional, so a bare loan maps cleanly).
 */
export type ReturnWithRelations = Return & {
  operator?: Operator | null;
  loan?: Loan | null;
};

export function toReturnObject(entity: ReturnWithRelations): ReturnObject {
  return {
    id: entity.id,
    returnDate: entity.returnDate,
    returnTime: entity.returnTime,
    loanId: entity.loanId,
    operatorId: entity.operatorId,
    operator: entity.operator ? toOperatorObject(entity.operator) : undefined,
    loan: entity.loan ? toLoanObject(entity.loan) : undefined,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
