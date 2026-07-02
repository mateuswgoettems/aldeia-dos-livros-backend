import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserObject } from '../../../user/presentation/graphql/user.type';
import { OperatorObject } from '../../../operator/presentation/graphql/operator.type';
import { CopyObject } from '../../../copy/presentation/graphql/copy.type';

@ObjectType()
export class LoanObject {
  @Field(() => Int)
  id: number;

  @Field()
  loanDateTime: Date;

  @Field()
  expectedReturnDate: Date;

  @Field({ nullable: true })
  returnDate?: Date;

  @Field(() => Int)
  operatorId: number;

  @Field(() => Int)
  copyId: number;

  @Field(() => Int)
  userId: number;

  @Field(() => OperatorObject, { nullable: true })
  operator?: OperatorObject;

  @Field(() => CopyObject, { nullable: true })
  copy?: CopyObject;

  @Field(() => UserObject, { nullable: true })
  user?: UserObject;

  @Field(() => Boolean)
  isOverdue: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class PaginatedLoansObject {
  @Field(() => [LoanObject])
  items: LoanObject[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  totalPages: number;
}
