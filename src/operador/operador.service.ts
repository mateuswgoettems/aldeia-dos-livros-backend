import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateOperadorDto } from './dto/create-operador.dto';
import { UpdateOperadorDto } from './dto/update-operador.dto';
import { OperadorRepository } from './operador.repository';

@Injectable()
export class OperadorService {
  constructor(
    @InjectRepository(OperadorRepository)
    private operadorRepository: OperadorRepository,
  ) {}

  create(createOperadorDto: CreateOperadorDto) {
    return this.operadorRepository.createOperador(createOperadorDto);
  }

  async findAll() {
    const operador = await this.operadorRepository.find({
      select: ['id', 'email', 'nome_usuario', 'nome_completo'],
    });

    if (operador.length === 0)
      throw new NotFoundException('Não foi encontrado nenhum Operador');

    return operador;
  }

  async findOne(id: number) {
    const operador = await this.operadorRepository.findOne(id, {
      select: ['id', 'nome_completo', 'nome_usuario', 'email'],
    });

    if (!operador)
      throw new NotFoundException('Não foi encontrado nenhum Operador');

    return operador;
  }

  async update(id: number, updateOperadorDto: UpdateOperadorDto) {
    const result = await this.operadorRepository.update(
      { id },
      updateOperadorDto,
    );

    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException('Operador não encontrado');
    }
  }

  async remove(id: number) {
    const result = await this.operadorRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException('Operador não encontrado');
    }
  }
}
