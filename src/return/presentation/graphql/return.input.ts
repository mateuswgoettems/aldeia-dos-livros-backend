import { Field, InputType, Int } from '@nestjs/graphql';
import { IsDateString, IsInt } from 'class-validator';

@InputType()
export class CreateReturnInput {
  @Field(() => Int)
  @IsInt()
  loanId: number;

  @Field(() => Int)
  @IsInt()
  operatorId: number;

  @Field()
  @IsDateString()
  returnDate: string;
}
