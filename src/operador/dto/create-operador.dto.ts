import { IsNumber, MaxLength, IsInt, IsEmpty, IsString, IsOptional, Matches, MinLength, IsNotEmpty, IsEmail } from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class CreateOperadorDto {
    
    @MaxLength(20, {
        message: 'Nome de Usuario com no maximo 20 caracteres'
    })
    @MinLength(8, {
        message: 'Deve possuir no minimo 6 caracteres'
    })
    @IsNotEmpty({
        message: 'Não pode estar vazio'
    })
    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    nome_usuario: string;

    @IsEmail({

    }, {
        message: 'Precisa ser um endereço de email'
    })
    @MaxLength(80, {
        message: 'Nome de Usuario com no maximo 80 caracteres'
    })
    @IsNotEmpty({
        message: 'Não pode estar vazio'
    })
    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    email: string;

    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    nome_completo: string;

    @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
		message:
			'A senha deve conter pelo menos uma letra maiúscula, uma letra minúscula, um número ou um símbulo',
	})
    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    senha: string;

    @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
		message:
			'A senha deve conter pelo menos uma letra maiúscula, uma letra minúscula, um número ou um símbulo',
	})
    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    confirmacao_senha: string;

}
