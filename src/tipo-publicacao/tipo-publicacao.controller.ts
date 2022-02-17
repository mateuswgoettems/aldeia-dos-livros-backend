import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { TipoPublicacaoService } from './tipo-publicacao.service';
import { CreateTipoPublicacaoDto } from './dto/create-tipo-publicacao.dto';
import { UpdateTipoPublicacaoDto } from './dto/update-tipo-publicacao.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Tipo de Publicação')
@Controller('tipo-publicacao')
export class TipoPublicacaoController {
  constructor(private readonly tipoPublicacaoService: TipoPublicacaoService) {}

  @Post()
  create(@Body() createTipoPublicacaoDto: CreateTipoPublicacaoDto) {
    return this.tipoPublicacaoService.create(createTipoPublicacaoDto);
  }

  @Get()
  findAll() {
    return this.tipoPublicacaoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tipoPublicacaoService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateTipoPublicacaoDto: UpdateTipoPublicacaoDto,
  ) {
    return this.tipoPublicacaoService.update(+id, updateTipoPublicacaoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.tipoPublicacaoService.remove(+id);
  }
}
