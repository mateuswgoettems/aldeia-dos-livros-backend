import { Field, InputType, PartialType } from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

@InputType()
export class CreateAuthorInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(60)
  name: string;
}

@InputType()
export class UpdateAuthorInput extends PartialType(CreateAuthorInput) {}

@InputType()
export class AuthorFilterInput {
  @Field({
    nullable: true,
    description: 'Matches part of the name, ignoring case.',
  })
  @IsOptional()
  @MaxLength(60)
  name?: string;
}
