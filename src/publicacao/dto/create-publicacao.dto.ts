import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, MaxLength, IsInt, IsEmpty, IsString, IsOptional } from "class-validator";
import { TipoPublicacao } from "src/tipo-publicacao/entities/tipo-publicacao.entity";

export class CreatePublicacaoDto {
    @IsNotEmpty({
        message: 'Informe o titulo da publicacao'
    })
    @ApiProperty({
        type: String,
        required: true,
        default: ' '
    })
    titulo: string;

    @IsInt()
    @IsNumber()
    @IsEmpty({
        message: 'Não Pode ser vazio'
    })
    @ApiProperty({
        type: Number,
        default: '2021',
    })
    ano_publicacao: number;

    @IsOptional()
    @IsString()
    @ApiProperty({
        type: String,
        default: ' '
    })
    isbn: string;

    @IsOptional()
    @IsString()
    @ApiProperty({
        type: String,
        default: ' '
    })
    editora: string;

    @IsOptional()
    @IsString()
    @ApiProperty({
        type: String,
        default: ' '
    })
    edicao: string;

    @ApiProperty({
        type: TipoPublicacao,
    })
    tipo_publicacao: TipoPublicacao;
}
