import { TipoUsuario } from 'src/tipo-usuario/entities/tipo-usuario.entity';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  MaxLength,
  MinLength,
  Matches,
  IsNumber,
  IsString,
  IsInt,
  IsOptional,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateUsuarioDto } from './create-usuario.dto';

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {
  @IsOptional()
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

  @IsOptional()
  @IsNotEmpty({
    message: 'Informe o nome completo do usuário',
  })
  @MaxLength(60, {
    message: 'O nome deve ter menos de 200 caracteres',
  })
  @IsOptional()
  @ApiProperty({
    description: 'Nome completo do Usuario',
    type: String,
    default: 'String',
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
    description: 'Nome de Usuario(nickname)',
    type: String,
    default: 'String',
  })
  usuario: string;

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
  confirmacao_senha: string;

  @IsOptional()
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

  @IsOptional()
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

  @IsOptional()
  @IsString()
  @MaxLength(50, {
    message: 'Logradouro com no maximo 50 caracteres',
  })
  @ApiProperty({
    description: 'Logradouro',
    type: String,
    default: 'String',
  })
  logradouro: string;

  @IsOptional()
  @IsNumber()
  @IsInt()
  @ApiProperty({
    description: 'Numero da Casa, prédio',
    type: Number,
  })
  numero: number;

  @IsOptional()
  @IsString()
  @MaxLength(30, {
    message: 'Bairro com no maximo 30 caracteres',
  })
  @ApiProperty({
    description: 'Bairro',
    nullable: false,
    type: String,
    default: 'String',
  })
  bairro: string;

  @IsOptional()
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

  @IsOptional()
  @IsString()
  @MaxLength(13, {
    message: 'Telefone com no max 13 caracteres',
  })
  @ApiProperty({
    type: Number,
    nullable: false,
    description: 'Telefone',
    default: 'String',
  })
  telefone: string;
}
