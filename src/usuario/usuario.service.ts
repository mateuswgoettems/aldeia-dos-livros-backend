import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UsuarioRepository } from './usuario.repository';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(UsuarioRepository)
    private usuarioRepository: UsuarioRepository,
  ) {}

  create(createUsuarioDto: CreateUsuarioDto) {
    return this.usuarioRepository.createUsuario(createUsuarioDto);
  }

  findAll() {
    return this.usuarioRepository.find({
      select: ['cpf', 'nome_completo', 'usuario', 'createdAt'],
    });
  }

  async findOne(id: number) {
    const usuario = await this.usuarioRepository.findOne(id, {
      select: ['nome_completo', 'profissao', 'email'],
    });

    if (!usuario) throw new NotFoundException('Usuario não encontrado');

    return usuario;
  }

  async update(id: number, updateUsuarioDto: UpdateUsuarioDto) {
    const result = await this.usuarioRepository.update(
      { id },
      updateUsuarioDto,
    );

    if (result.affected > 0) {
      const user = await this.findOne(id);
      return user;
    }
    throw new NotFoundException('Usuario não encontrado');
  }

  async remove(id: number) {
    const result = await this.usuarioRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException(
        'Não foi encontrado nenhum usuario com o Id informado',
      );
    }
  }
}
