import { PartialType } from '@nestjs/mapped-types';
import { CreateExemplarDto } from './create-exemplar.dto';
import { IsNotEmpty, IsOptional, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Publicacao } from "src/publicacao/entities/publicacao.entity";

export class UpdateExemplarDto extends PartialType(CreateExemplarDto) {
    @IsOptional()
    @IsNotEmpty({
        message: 'Informe um status para o exemplar'
    })
    @MaxLength(15, {
        message: 'Tamanho não deve ultrapassar os 15 caracteres'
    })
    @ApiProperty({
        description: 'Status do exemplar',
        maxLength: 15,
        required: false,
        type: String
    })
    status: string;

    @IsOptional()
    @IsNotEmpty({
        message: 'Valor não pode ser vazio'
    })
    @ApiProperty({
        description: 'À qual publicacao o Exemplar pertence',
        required: false,
        type: Publicacao
    })
    publicacao: Publicacao;
}
