import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DevolucaoService } from './devolucao.service';
import { CreateDevolucaoDto } from './dto/create-devolucao.dto';
import { UpdateDevolucaoDto } from './dto/update-devolucao.dto';

@ApiTags('Devolução')
@Controller('devolucao')
export class DevolucaoController {
  constructor(private readonly devolucaoService: DevolucaoService) {}

  @Post()
  create(@Body(ValidationPipe) createDevolucaoDto: CreateDevolucaoDto) {
    return this.devolucaoService.create(createDevolucaoDto);
  }

  @Get()
  findAll() {
    return this.devolucaoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.devolucaoService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateDevolucaoDto: UpdateDevolucaoDto,
  ) {
    return this.devolucaoService.update(+id, updateDevolucaoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.devolucaoService.remove(+id);
  }
}
