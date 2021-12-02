import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UsuarioRepository } from 'src/usuario/usuario.repository';
import { CreateTipoUsuarioDto } from './dto/create-tipo-usuario.dto';
import { UpdateTipoUsuarioDto } from './dto/update-tipo-usuario.dto';
import { TipoUsuarioRepository } from './tipo-usuario.repository';

@Injectable()
export class TipoUsuarioService {

  constructor(
    @InjectRepository(TipoUsuarioRepository)
    private tipousuarioRepository: TipoUsuarioRepository,
    @InjectRepository(UsuarioRepository)
    private usuarioRepository: UsuarioRepository
  ) { }

  create(createTipoUsuarioDto: CreateTipoUsuarioDto) {
    return this.tipousuarioRepository.createTipoUsuario(createTipoUsuarioDto)
  }

  async findAll() {
    const tipoUsuario = await this.tipousuarioRepository.find()

    if (!tipoUsuario) throw new NotFoundException('Não existe Tipos de usuario')

    return tipoUsuario;
  }

  async findOne(id: number) {
    const tipoUsuario = await this.tipousuarioRepository.findOne(id, {
      select: ['id', 'descricao', 'createdAt', 'updatedAt']
    })

    if (!tipoUsuario) throw new NotFoundException('Usuario não encontrado');

    return tipoUsuario;
  }

  async update(id: number, updateTipoUsuarioDto: UpdateTipoUsuarioDto) {
    const result = await this.tipousuarioRepository.update({ id }, updateTipoUsuarioDto);

    if (result.affected > 0) {
      const user = await this.findOne(id);
      return user;
    }
    throw new NotFoundException('Tipo de usuario não encontrado');
  }

  async remove(id: number) {

    const result = await this.tipousuarioRepository.delete({ id: id });
    
    if(result.affected === 0){
      throw new NotFoundException('Não foi encontrado um tipo de usuario com esse Id')
    }
  }
}
