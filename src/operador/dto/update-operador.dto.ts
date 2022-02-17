import { PartialType } from '@nestjs/mapped-types';
import { CreateOperadorDto } from './create-operador.dto';
import {
  IsOptional,
  IsNotEmpty,
  MaxLength,
  MinLength,
  Matches,
  IsEmail,
  IsPositive,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateOperadorDto extends PartialType(CreateOperadorDto) {
  @IsOptional()
  @IsEmail(
    {},
    {
      message: 'Precisa ser um endereço de email',
    },
  )
  @MaxLength(80, {
    message: 'Nome de Usuario com no maximo 80 caracteres',
  })
  @IsNotEmpty({
    message: 'Não pode estar vazio',
  })
  @ApiProperty({
    type: String,
    required: true,
    default: 'String',
  })
  email: string;

  @IsOptional()
  @IsNotEmpty({
    message: 'Informe o nome de usuario',
  })
  @MaxLength(60, {
    message: 'O nome deve ter menos de 60 caracteres',
  })
  @ApiProperty({
    description: 'Nome Completo do Operador',
    type: String,
    default: 'String',
    required: false,
  })
  nome_completo: string;

  @IsOptional()
  @IsNotEmpty({
    message: 'Informe o nome de usuario',
  })
  @MaxLength(20, {
    message: 'O nome deve ter menos de 20 caracteres',
  })
  @ApiProperty({
    description: 'Nickname do Operador',
    type: String,
    default: 'String',
    required: false,
  })
  nome_usuario: string;

  @IsOptional()
  @IsNotEmpty({
    message: 'Informe uma senha',
  })
  @MinLength(6, {
    message: 'A senha deve ter no mínimo 6 caracteres',
  })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message:
      'A senha deve conter pelo menos uma letra maiúscula, uma letra minúscula, um número ou um símbulo',
  })
  @MaxLength(20, {
    message: 'A senha deve ter no máximo 20 caracteres',
  })
  @ApiProperty({
    description: 'Senha do Operador',
    type: String,
    default: 'String',
    required: false,
  })
  senha: string;

  @IsOptional()
  @IsNotEmpty({
    message: 'Informe uma senha',
  })
  @MinLength(6, {
    message: 'A senha deve ter no mínimo 6 caracteres',
  })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message:
      'A senha deve conter pelo menos uma letra maiúscula, uma letra minúscula, um número ou um símbulo',
  })
  @MaxLength(20, {
    message: 'A senha deve ter no máximo 20 caracteres',
  })
  @ApiProperty({
    description: 'Confirmação de senha do Operador',
    type: String,
    default: 'String',
    required: false,
  })
  confirmacao_senha: string;
}
