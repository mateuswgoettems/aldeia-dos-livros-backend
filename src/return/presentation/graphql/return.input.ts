import { Field, InputType, Int } from '@nestjs/graphql';
import { IsDateString, IsInt, IsOptional } from 'class-validator';

@InputType()
export class CreateReturnInput {
  @Field(() => Int)
  @IsInt()
  loanId: number;

  @Field(() => Int, {
    nullable: true,
    deprecationReason:
      'Ignored. The server now records the operator from the authenticated session.',
  })
  @IsOptional()
  @IsInt()
  operatorId?: number;

  @Field({
    nullable: true,
    deprecationReason:
      'Ignored. The server now stamps the return date/time automatically.',
  })
  @IsOptional()
  @IsDateString()
  returnDate?: string;
}
