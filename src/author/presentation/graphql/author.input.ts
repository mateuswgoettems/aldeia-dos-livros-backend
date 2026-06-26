import { Field, InputType, PartialType } from '@nestjs/graphql';
import { IsNotEmpty, MaxLength } from 'class-validator';

@InputType()
export class CreateAuthorInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(60)
  name: string;
}

@InputType()
export class UpdateAuthorInput extends PartialType(CreateAuthorInput) {}
