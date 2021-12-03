import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsString } from "class-validator";
import { Emprestimo } from "src/emprestimo/entities/emprestimo.entity";
import { Operador } from "src/operador/entities/operador.entity";

export class CreateDevolucaoDto {

    @IsDateString({}, {
        message: 'o Valor deve ser do tipo Datetime'
    })
    @ApiProperty({
        type: Date,
        default: 'Date',
        required: true
    })
    data_devolucao: Date;

    @IsString({
        message: 'Hora da Devolucao: HH:MM:SS'
    })
    @ApiProperty({
        type: String,
        default: '00:00:00',
        required: true
    })
    hora_devolucao: string;

    @ApiProperty({
        type: Emprestimo,
        required: true
    })
    emprestimo: Emprestimo;

    @ApiProperty({
        type: Operador
    })
    operador: Operador;


}
