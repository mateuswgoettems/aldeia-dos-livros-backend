import { ApiProperty } from "@nestjs/swagger";
import { IsEmpty, IsNegative, IsNumber, IsOptional, IsPositive, MaxLength } from "class-validator";

export class CreateTipoUsuarioDto {
    @IsEmpty({
        message: 'Não pode ser vazio'
    })
    @MaxLength(30, {
        message: 'Maximo 30 caracteres'
    })
    @ApiProperty({
        description: 'Descrição do Tipo de Usuário',
        default: 'String',
        type: String,
        title: 'Descrição',
        maxLength: 30
    })
    descricao: string;

    @IsOptional()
    @IsNumber()
    @IsPositive({
        message: 'Valor precisa ser positivo'
    })
    @ApiProperty({
        description: 'Quantidade de Dias Emprestimo',
        default: 0,
        type: Number,
        title: 'Quantidade Dias Emprestimo',
        required: false
    })
    qtd_dias_emprestimo: number;

    @IsOptional()
    @IsNumber()
    @IsPositive({
        message: 'Valor precisa ser positivo'
    })
    @ApiProperty({
        description: 'Quantidade de Publicações Max que o usuário pode obter ao mesmo tempo',
        default: 0,
        type: Number,
        title: 'Quantidade de Publicações',
        required: false
    })
    qtd_publicacoes: number;
}
