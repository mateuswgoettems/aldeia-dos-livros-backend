import { PartialType } from '@nestjs/mapped-types';
import { CreateAutorDto } from './create-autor.dto';
import { MaxLength, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateAutorDto extends PartialType(CreateAutorDto) {

    @IsNotEmpty({
        message: 'Informe um Nome'
    })
    @MaxLength(60, {
        message: 'O Nome deve ter menos de 60 caracteres'
    })
    @ApiProperty({
        type: String,
        description: 'Nome Autor',
        default: 'String'
    })
    name: string;
}
