import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { TipoUsuarioService } from './tipo-usuario.service';
import { CreateTipoUsuarioDto } from './dto/create-tipo-usuario.dto';
import { UpdateTipoUsuarioDto } from './dto/update-tipo-usuario.dto';
import { TipoUsuario } from './entities/tipo-usuario.entity';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Tipo de Usuário')
@Controller('tipo-usuario')
export class TipoUsuarioController {
  constructor(private readonly tipoUsuarioService: TipoUsuarioService) {}

  @ApiBody({ type: CreateTipoUsuarioDto })
  @ApiCreatedResponse({ description: 'Tipo de Usuário criado com sucesso' })
  @Post()
  create(@Body() createTipoUsuarioDto: CreateTipoUsuarioDto) {
    return this.tipoUsuarioService.create(createTipoUsuarioDto);
  }

  @Get()
  @ApiNotFoundResponse({
    description: 'Não foi encontrado nenhum tipo de usuario',
  })
  @ApiOkResponse({ description: 'Foi encontrado um ou mais usuarios' })
  @ApiInternalServerErrorResponse({
    description: 'Não foi possível salvar o tipo de usuário no banco de dados',
  })
  @ApiBadRequestResponse({ description: 'Erro no cliente' })
  findAll() {
    return this.tipoUsuarioService.findAll();
  }

  @Get(':id')
  @ApiNotFoundResponse({
    description: 'Não foi encontrado nenhum tipo de usuario com esse Id',
  })
  @ApiOkResponse({ description: 'Usuario encontrado' })
  @ApiInternalServerErrorResponse({
    description: 'Não foi possível salvar o tipo de usuário no banco de dados',
  })
  @ApiBadRequestResponse({ description: 'Erro no cliente' })
  findOne(@Param('id') id: string) {
    return this.tipoUsuarioService.findOne(+id);
  }

  @ApiNotFoundResponse({
    description: 'Não foi encontrado nenhum tipo de usuario com esse Id',
  })
  @ApiOkResponse({ description: 'Update feito com sucesso' })
  @ApiInternalServerErrorResponse({
    description:
      'Não foi possível atualizar o tipo de usuário no banco de dados',
  })
  @ApiBadRequestResponse({ description: 'Erro no cliente' })
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateTipoUsuarioDto: UpdateTipoUsuarioDto,
  ) {
    return this.tipoUsuarioService.update(+id, updateTipoUsuarioDto);
  }

  @Delete(':id')
  remove(@Param('id') id: TipoUsuario) {
    return this.tipoUsuarioService.remove(+id);
  }
}
