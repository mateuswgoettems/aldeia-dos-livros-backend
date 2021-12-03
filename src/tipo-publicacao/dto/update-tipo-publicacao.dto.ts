import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { CreateTipoPublicacaoDto } from './create-tipo-publicacao.dto';

export class UpdateTipoPublicacaoDto extends PartialType(CreateTipoPublicacaoDto) {
    @IsString({
        message: 'Valor precisa ser uma string'
    })
    @MaxLength(50, {
        message: 'Maximo 50 caracteres'
    })
    @ApiProperty({
        description: 'Descrição do Tipo de Publicação',
        maxLength: 50,
        required: true,
        nullable: false,
        type: String
    })
    descricao: string;
}
