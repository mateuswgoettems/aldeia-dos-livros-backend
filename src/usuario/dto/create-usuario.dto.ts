import { Optional } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  MaxLength,
  MinLength,
  Matches,
  IsNumber,
  IsString,
  IsInt,
  IsObject,
} from 'class-validator';
import { TipoUsuario } from '../../tipo-usuario/entities/tipo-usuario.entity';

export class CreateUsuarioDto {
  @IsNotEmpty({
    message: 'Informe um endereço de email',
  })
  @IsEmail(
    {},
    {
      message: 'Informe um endereço de email válido',
    },
  )
  @MaxLength(80, {
    message: 'O endereço de email deve ter menos de 80 caracteres',
  })
  @ApiProperty({
    description: 'Email Usuário',
    default: 'String',
    type: String,
  })
  email: string;

  @IsNotEmpty({
    message: 'Informe um cpf',
  })
  @MaxLength(14, {
    message: 'o cpf deve ter no maximo 14 caracteres',
  })
  @ApiProperty({
    description: 'cpf usuario',
    default: 'String',
    type: String,
  })
  cpf: string;

  @IsNotEmpty({
    message: 'Informe um numero de matricula',
  })
  @MaxLength(10, {
    message: 'a matricula deve ter no maximo 10 caracteres',
  })
  @ApiProperty({
    description: 'matricula do usuario',
    default: 'String',
    type: String,
  })
  matricula: string;

  @IsNotEmpty({
    message: 'Informe o nome completo do usuário',
  })
  @MaxLength(60, {
    message: 'O nome deve ter menos de 200 caracteres',
  })
  @ApiProperty({
    description: 'Nome completo do Usuario',
    type: String,
    default: 'String',
  })
  nome_completo: string;

  @IsNotEmpty({
    message: 'Informe o nome de usuario',
  })
  @MaxLength(20, {
    message: 'O nome deve ter menos de 20 caracteres',
  })
  @ApiProperty({
    description: 'Nome de Usuario(nickname)',
    type: String,
    default: 'String',
  })
  usuario: string;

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
    description: 'Senha usuário',
    type: String,
    default: 'String',
  })
  senha: string;

  @IsNotEmpty({
    message: 'Informe a confirmação de senha',
  })
  @MinLength(6, {
    message: 'A confirmação de senha deve ter no mínimo 6 caracteres',
  })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message:
      'A senha deve conter pelo menos uma letra maiúscula, uma letra minúscula, um número ou um símbulo',
  })
  @ApiProperty({
    description: 'Senha usuário',
    type: String,
    default: 'String',
  })
  confirmacao_senha: string;

  @IsNotEmpty({
    message: 'Informe uma profissao',
  })
  @MaxLength(50, {
    message: 'Profissao com no maximo 50 caracteres',
  })
  @ApiProperty({
    description: 'Profissão do usuario',
    type: String,
    default: 'string',
  })
  profissao: string;

  @MaxLength(1, {
    message:
      'Sexo M(masculino),F(feminino), NB(Não binário) ou NI(não infomado)',
  })
  @ApiProperty({
    description: 'Abreviação do gênero do usuario',
    type: String,
    default: 'M',
  })
  sexo: string;

  @IsString()
  @Optional()
  @MaxLength(50, {
    message: 'Logradouro com no maximo 50 caracteres',
  })
  @ApiPropertyOptional({
    description: 'Logradouro',
    type: String,
    default: 'String',
  })
  logradouro: string;

  @IsNumber()
  @IsInt()
  @Optional()
  @ApiPropertyOptional({
    description: 'Numero da Casa, prédio',
    type: Number,
  })
  numero: number;

  @IsString()
  @Optional()
  @MaxLength(30, {
    message: 'Bairro com no maximo 30 caracteres',
  })
  @ApiPropertyOptional({
    description: 'Bairro',
    nullable: false,
    type: String,
    default: 'String',
  })
  bairro: string;

  @IsString()
  @MaxLength(2, {
    message: 'UF com no maximo 2 caracteres',
  })
  @ApiProperty({
    description: 'UF',
    nullable: false,
    type: String,
    default: 'String',
  })
  UF: string;

  @IsString()
  @MaxLength(13, {
    message: 'Telefone com no max 13 caracteres',
  })
  @ApiPropertyOptional({
    type: Number,
    nullable: false,
    description: 'Telefone',
    default: 'String',
  })
  telefone: string;

  @IsObject()
  @ApiProperty({
    type: TipoUsuario,
    nullable: false,
    description: 'Tipo de Usuario',
  })
  tipo_usuario: TipoUsuario;
}
