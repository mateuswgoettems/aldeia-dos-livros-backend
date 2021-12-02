import { PartialType } from '@nestjs/mapped-types';
import { IsNumber, MaxLength, IsInt, IsEmpty, IsString, IsOptional } from 'class-validator';
import { CreatePublicacaoDto } from './create-publicacao.dto';
import { ApiProperty } from "@nestjs/swagger";
import { TipoPublicacao } from "src/tipo-publicacao/entities/tipo-publicacao.entity";


export class UpdatePublicacaoDto extends PartialType(CreatePublicacaoDto) {
    @IsOptional()
    @ApiProperty({
        description: 'Titulo',
        type: String,
        required: true,
        default: ' '
    })
    titulo: string;

    @IsOptional()
    @IsInt()
    @IsNumber()
    @ApiProperty({
        description: 'Ano Publicacao',
        type: Number,
        default: '2021',
    })
    ano_publicacao: number;

    @IsOptional()
    @IsString()
    @ApiProperty({
        description: 'Isbn',
        type: String,
        default: ' '
    })
    isbn: string;

    @IsOptional()
    @IsString()
    @ApiProperty({
        description: 'Editora',
        type: String,
        default: ' '
    })
    editora: string;

    @IsOptional()
    @IsString()
    @ApiProperty({
        description: 'Edição',
        type: String,
        default: ' '
    })
    edicao: string;

    @IsOptional()
    @ApiProperty({
        description: 'Tipo Publicação',
        type: TipoPublicacao,
    })
    tipo_publicacao: TipoPublicacao;
}
