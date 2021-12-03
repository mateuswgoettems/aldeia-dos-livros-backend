import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, MaxLength } from "class-validator";
import { Publicacao } from "src/publicacao/entities/publicacao.entity";


export class CreateExemplarDto {

    @IsNotEmpty({
        message: 'Informe um status para o exemplar'
    })
    @MaxLength(15, {
        message: 'Tamanho não deve ultrapassar os 15 caracteres'
    })
    @ApiProperty({
        description: 'Status do exemplar',
        maxLength: 15,
        required: true,
        nullable: false,
        type: String
    })
    status: string;

    @IsNotEmpty({
        message: 'Valor não pode ser vazio'
    })
    @ApiProperty({
        description: 'À qual publicacao o Exemplar perntece',
        required: true,
        nullable: false,
        type: Publicacao
    })
    publicacao: Publicacao;
}
