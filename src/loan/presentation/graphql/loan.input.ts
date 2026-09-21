import { Field, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { IsDateString, IsEnum, IsInt, IsOptional } from 'class-validator';

export enum LoanStatus {
  ACTIVE = 'ACTIVE',
  RETURNED = 'RETURNED',
}

registerEnumType(LoanStatus, { name: 'LoanStatus' });

@InputType()
export class LoanFilterInput {
  @Field(() => LoanStatus, { nullable: true })
  @IsOptional()
  @IsEnum(LoanStatus)
  status?: LoanStatus;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  userId?: number;

  @Field({ nullable: true })
  @IsOptional()
  startDate?: Date;

  @Field({ nullable: true })
  @IsOptional()
  endDate?: Date;
}

@InputType()
export class CreateLoanInput {
  @Field(() => Int, {
    nullable: true,
    deprecationReason:
      'Ignored. The server now records the operator from the authenticated session.',
  })
  @IsOptional()
  @IsInt()
  operatorId?: number;

  @Field(() => Int)
  @IsInt()
  copyId: number;

  @Field(() => Int)
  @IsInt()
  userId: number;

  @Field()
  @IsDateString()
  expectedReturnDate: string;
}
