import { PartialType } from '@nestjs/mapped-types';
import { CreateDevolucaoDto } from './create-devolucao.dto';

export class UpdateDevolucaoDto extends PartialType(CreateDevolucaoDto) {}
