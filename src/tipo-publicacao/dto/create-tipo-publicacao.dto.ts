import { ApiProperty } from '@nestjs/swagger';
import {
	IsNotEmpty,
	MaxLength,
} from 'class-validator';

export class CreateTipoPublicacaoDto {
    @IsNotEmpty({
        message: 'Informe uma descrição'
    })
    @MaxLength(50,{
        message: 'Tamanho Maximo 50 Caracteres'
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
