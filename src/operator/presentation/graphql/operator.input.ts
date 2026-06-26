import { Field, InputType, PartialType } from '@nestjs/graphql';
import {
  IsEmail,
  IsNotEmpty,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PASSWORD_REGEX = /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

@InputType()
export class CreateOperatorInput {
  @Field()
  @IsEmail()
  @MaxLength(80)
  email: string;

  @Field()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(20)
  username: string;

  @Field()
  @IsNotEmpty()
  @MaxLength(60)
  fullName: string;

  @Field()
  @MinLength(6)
  @MaxLength(32)
  @Matches(PASSWORD_REGEX, { message: 'Password too weak' })
  password: string;
}

@InputType()
export class UpdateOperatorInput extends PartialType(CreateOperatorInput) {}
