import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { PublicacaoService } from './publicacao.service';
import { CreatePublicacaoDto } from './dto/create-publicacao.dto';
import { UpdatePublicacaoDto } from './dto/update-publicacao.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Publicação')
@Controller('publicacao')
export class PublicacaoController {
  constructor(private readonly publicacaoService: PublicacaoService) {}

  @Post()
  create(@Body() createPublicacaoDto: CreatePublicacaoDto) {
    return this.publicacaoService.create(createPublicacaoDto);
  }

  @Get()
  findAll() {
    return this.publicacaoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.publicacaoService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePublicacaoDto: UpdatePublicacaoDto,
  ) {
    return this.publicacaoService.update(+id, updatePublicacaoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.publicacaoService.remove(+id);
  }
}
