import { Field, InputType, Int } from '@nestjs/graphql';
import { IsDateString, IsInt } from 'class-validator';

@InputType()
export class CreateLoanInput {
  @Field(() => Int)
  @IsInt()
  operatorId: number;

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
