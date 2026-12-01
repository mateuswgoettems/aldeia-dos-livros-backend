import { Field, InputType } from '@nestjs/graphql';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PASSWORD_REGEX = /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

@InputType()
export class SignUpInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(14)
  cpf: string;

  @Field()
  @IsNotEmpty()
  @MaxLength(60)
  fullName: string;

  @Field()
  @IsNotEmpty()
  @MaxLength(20)
  username: string;

  @Field()
  @IsEmail()
  @MaxLength(80)
  email: string;

  @Field()
  @MinLength(6)
  @MaxLength(32)
  @Matches(PASSWORD_REGEX, { message: 'Password too weak' })
  password: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(13)
  phone?: string;
}
