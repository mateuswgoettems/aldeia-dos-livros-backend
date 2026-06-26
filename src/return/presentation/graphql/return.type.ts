import { Field, Int, ObjectType } from '@nestjs/graphql';
import { OperatorObject } from '../../../operator/presentation/graphql/operator.type';
import { LoanObject } from '../../../loan/presentation/graphql/loan.type';

@ObjectType()
export class ReturnObject {
  @Field(() => Int)
  id: number;

  @Field()
  returnDate: Date;

  @Field()
  returnTime: Date;

  @Field(() => Int)
  loanId: number;

  @Field(() => Int)
  operatorId: number;

  @Field(() => LoanObject, { nullable: true })
  loan?: LoanObject;

  @Field(() => OperatorObject, { nullable: true })
  operator?: OperatorObject;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
