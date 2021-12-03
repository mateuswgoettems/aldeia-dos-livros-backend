import { PartialType } from '@nestjs/mapped-types';
import { CreateTipoUsuarioDto } from './create-tipo-usuario.dto';
import { IsEmpty, IsNegative, IsNumber, IsOptional, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UpdateTipoUsuarioDto extends PartialType(CreateTipoUsuarioDto) {
    @IsEmpty({
        message: 'Não pode ser vazio'
    })
    @MaxLength(30, {
        message: 'Maximo 30 caracteres'
    })
    @IsOptional()
    @ApiProperty({
        description: 'Descrição do Tipo de Usuário',
        default: 'String',
        type: String,
        title: 'Descrição',
        maxLength: 30
    })
    descricao: string;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    @IsOptional()
    @ApiProperty({
        description: 'Quantidade de Dias Emprestimo',
        default: 0,
        type: Number,
        title: 'Quantidade Dias Emprestimo',
        required: false
    })
    qtd_dias_emprestimo: number;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    @IsOptional()
    @ApiProperty({
        description: 'Quantidade de Publicações Max que o usuário pode obter ao mesmo tempo',
        default: 0,
        type: Number,
        title: 'Quantidade de Publicações',
        required: false
    })
    qtd_publicacoes: number;
}
