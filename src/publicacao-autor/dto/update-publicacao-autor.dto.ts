import { PartialType } from '@nestjs/mapped-types';
import { CreatePublicacaoAutorDto } from './create-publicacao-autor.dto';

export class UpdatePublicacaoAutorDto extends PartialType(CreatePublicacaoAutorDto) {}
