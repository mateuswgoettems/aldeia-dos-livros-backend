import { PartialType } from '@nestjs/mapped-types';
import { CreateTipoUsuarioDto } from './create-tipo-usuario.dto';
import { IsEmpty, IsNegative, IsNumber, IsOptional, MaxLength } from "class-validator";


export class UpdateTipoUsuarioDto extends PartialType(CreateTipoUsuarioDto) {
    @IsEmpty({
        message: 'Não pode ser vazio'
    })
    @MaxLength(30, {
        message: 'Maximo 30 caracteres'
    })
    @IsOptional()
    descricao: string;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    @IsOptional()
    qtd_dias_emprestimo: number;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    @IsOptional()
    qtd_publicacoes: number;
}
