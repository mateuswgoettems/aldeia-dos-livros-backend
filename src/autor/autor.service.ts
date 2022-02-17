import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AutorRepository } from './autor.repository';
import { CreateAutorDto } from './dto/create-autor.dto';
import { UpdateAutorDto } from './dto/update-autor.dto';

@Injectable()
export class AutorService {
  constructor(
    @InjectRepository(AutorRepository)
    private autorRepository: AutorRepository,
  ) {}

  create(createAutorDto: CreateAutorDto) {
    return this.autorRepository.createAutor(createAutorDto);
  }

  async findAll() {
    const autor = await this.autorRepository.find();

    if (!autor)
      throw new NotFoundException('Não Existe nenhum autor cadastrado');

    return autor;
  }

  async findOne(id: number) {
    const autor = await this.autorRepository.findOne(id);

    if (!autor) throw new NotFoundException('Autor não encontrado');

    return autor;
  }

  async update(id: number, updateAutorDto: UpdateAutorDto) {
    const result = await this.autorRepository.update({ id }, updateAutorDto);
    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException('Autor não encontrado');
    }
  }

  async remove(id: number) {
    const result = await this.autorRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException('Não foi encontrado um Autor com esse ID');
    }
  }
}
