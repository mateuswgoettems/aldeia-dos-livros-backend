import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateTipoUsuarioDto } from './dto/create-tipo-usuario.dto';
import { UpdateTipoUsuarioDto } from './dto/update-tipo-usuario.dto';
import { TipoUsuarioRepository } from './tipo-usuario.repository';

@Injectable()
export class TipoUsuarioService {

  constructor(
    @InjectRepository(TipoUsuarioRepository)
    private tipousuarioRepository: TipoUsuarioRepository
  ) { }

  create(createTipoUsuarioDto: CreateTipoUsuarioDto) {
    return this.tipousuarioRepository.createTipoUsuario(createTipoUsuarioDto)
  }

  findAll() {
    return this.tipousuarioRepository.find()
  }

  findOne(id: number) {
    return `This action returns a #${id} tipoUsuario`;
  }

  update(id: number, updateTipoUsuarioDto: UpdateTipoUsuarioDto) {
    return `This action updates a #${id} tipoUsuario`;
  }

  remove(id: number) {
    return `This action removes a #${id} tipoUsuario`;
  }
}
