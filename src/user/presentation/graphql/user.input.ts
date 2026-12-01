import { Field, InputType, Int, PartialType } from '@nestjs/graphql';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../domain/user-role.enum';

const PASSWORD_REGEX = /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

@InputType()
export class CreateUserInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(14)
  cpf: string;

  @Field()
  @IsNotEmpty()
  @MaxLength(10)
  matricula: string;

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

  @Field(() => UserRole, { nullable: true })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  mustChangePassword?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(50)
  profession?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(2)
  gender?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(50)
  streetAddress?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  addressNumber?: number;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(30)
  neighborhood?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(2)
  uf?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(13)
  phone?: string;
}

@InputType()
export class UpdateUserInput extends PartialType(CreateUserInput) {
  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

@InputType()
export class UserFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(100)
  search?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
