import { Field, InputType, PartialType } from '@nestjs/graphql';
import { IsNotEmpty, MaxLength } from 'class-validator';

@InputType()
export class CreatePublicationTypeInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(50)
  description: string;
}

@InputType()
export class UpdatePublicationTypeInput extends PartialType(
  CreatePublicationTypeInput,
) {}
