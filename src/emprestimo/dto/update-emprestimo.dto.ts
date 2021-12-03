import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsOptional } from 'class-validator';
import { Exemplar } from 'src/exemplar/entities/exemplar.entity';
import { Operador } from 'src/operador/entities/operador.entity';
import { Usuario } from 'src/usuario/entities/usuario.entity';
import { ApiProperty } from '@nestjs/swagger';
import { CreateEmprestimoDto } from './create-emprestimo.dto';


export class UpdateEmprestimoDto extends PartialType(CreateEmprestimoDto) {
    @IsOptional()
    @IsDateString({
        message: 'Precisa ser uma data no formato da ISO 8601'
    })
    @ApiProperty({
		description: 'Data',
		type: Date
	})
    hora_data_emprestimo: Date;

    @IsDateString({
        message: 'Precisa ser uma data no formato da ISO 8601'
    })
    @ApiProperty({
        description: 'Data Prevista da Devolução',
        type: Date,
    })
    data_prevista_devolucao: Date;

    @ApiProperty({
        description: 'Operador',
        type: Operador,
        default: '{}'
    })
    operador: Operador;

    @ApiProperty({
        description: 'Exemplar',
        type: Exemplar
    })
    exemplar: Exemplar;

    @ApiProperty({
        description: 'Usuario',
        type: Usuario
    })
    usuario: Usuario;

}
