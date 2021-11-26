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
    descricao: string;
}
