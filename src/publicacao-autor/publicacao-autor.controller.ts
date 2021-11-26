import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PublicacaoAutorService } from './publicacao-autor.service';
import { CreatePublicacaoAutorDto } from './dto/create-publicacao-autor.dto';
import { UpdatePublicacaoAutorDto } from './dto/update-publicacao-autor.dto';

@Controller('publicacao-autor')
export class PublicacaoAutorController {
  constructor(private readonly publicacaoAutorService: PublicacaoAutorService) {}

  @Post()
  create(@Body() createPublicacaoAutorDto: CreatePublicacaoAutorDto) {
    return this.publicacaoAutorService.create(createPublicacaoAutorDto);
  }

  @Get()
  findAll() {
    return this.publicacaoAutorService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.publicacaoAutorService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePublicacaoAutorDto: UpdatePublicacaoAutorDto) {
    return this.publicacaoAutorService.update(+id, updatePublicacaoAutorDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.publicacaoAutorService.remove(+id);
  }
}
