import { IsEmpty, IsNegative, IsNumber, IsOptional, MaxLength } from "class-validator";

export class CreateTipoUsuarioDto {
    @IsEmpty({
        message: 'Não pode ser vazio'
    })
    @MaxLength(30, {
        message: 'Maximo 30 caracteres'
    })
    descricao: string;

    @IsOptional()
    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    qtd_dias_emprestimo: number;

    @IsOptional()
    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    qtd_publicacoes: number;
}
