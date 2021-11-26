import { IsEmpty, IsNegative, IsNumber, MaxLength } from "class-validator";

export class CreateTipoUsuarioDto {
    @IsEmpty({
        message: 'Não pode ser vazio'
    })
    @MaxLength(30, {
        message: 'Maximo 30 caracteres'
    })
    descricao: string;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    qtd_dias_emprestimo: number;

    @IsNumber()
    @IsNegative({
        message: 'Valor não pode ser negativo'
    })
    qtd_publicacoes: number;
}
