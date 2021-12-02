import { ApiProperty } from '@nestjs/swagger';
import { MaxLength, IsNotEmpty } from 'class-validator';

export class CreateAutorDto { 
    @IsNotEmpty({
        message: 'Informe um Nome'
    })
    @MaxLength(60, {
        message: 'O Nome deve ter menos de 60 caracteres'
    })
    @ApiProperty({
        type: String,
        default: ' '
    })
    name: string;
}
