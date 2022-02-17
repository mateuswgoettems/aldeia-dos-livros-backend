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
import { ExemplarService } from './exemplar.service';
import { CreateExemplarDto } from './dto/create-exemplar.dto';
import { UpdateExemplarDto } from './dto/update-exemplar.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Exemplar')
@Controller('exemplar')
export class ExemplarController {
  constructor(private readonly exemplarService: ExemplarService) {}

  @Post()
  create(@Body(ValidationPipe) createExemplarDto: CreateExemplarDto) {
    return this.exemplarService.create(createExemplarDto);
  }

  @Get()
  findAll() {
    return this.exemplarService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.exemplarService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateExemplarDto: UpdateExemplarDto,
  ) {
    return this.exemplarService.update(+id, updateExemplarDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.exemplarService.remove(+id);
  }
}
