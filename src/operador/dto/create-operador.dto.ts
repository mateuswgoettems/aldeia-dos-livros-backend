import { IsNumber, MaxLength, IsInt, IsEmpty, IsString, IsOptional, Matches, MinLength, IsNotEmpty } from 'class-validator';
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

    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    salt: string;

    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    confirmationToken: string;

    @ApiProperty({
        type: String,
        required: true,
        default: 'String'
    })
    recoverToken: string;


}
