import { Field, InputType } from '@nestjs/graphql';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

const PASSWORD_REGEX = /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

@InputType()
export class ChangePasswordInput {
  @Field()
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @Field()
  @IsString()
  @MinLength(6)
  @MaxLength(32)
  @Matches(PASSWORD_REGEX, { message: 'newPassword too weak' })
  newPassword: string;
}
