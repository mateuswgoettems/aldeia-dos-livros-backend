import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateEmprestimoDto } from './dto/create-emprestimo.dto';
import { UpdateEmprestimoDto } from './dto/update-emprestimo.dto';
import { EmprestimoRepository } from './emprestimo.repository';

@Injectable()
export class EmprestimoService {
  constructor(
    @InjectRepository(EmprestimoRepository)
    private emprestimoRepository: EmprestimoRepository,
  ) {}

  create(createEmprestimoDto: CreateEmprestimoDto) {
    return this.emprestimoRepository.createEmprestimo(createEmprestimoDto);
  }

  async findAll() {
    const emprestimo = await this.emprestimoRepository.find({});

    if (emprestimo.length === 0)
      throw new NotFoundException('Não foi emcontrado nenhum emprestimo');

    return emprestimo;
  }

  async findOne(id: number) {
    const emprestimo = await this.emprestimoRepository.findOne(id);

    if (!emprestimo)
      throw new NotFoundException(
        'Não foi encontrado nenhum emprestimo com esse ID',
      );
  }

  async update(id: number, updateEmprestimoDto: UpdateEmprestimoDto) {
    const result = await this.emprestimoRepository.update(
      { id },
      updateEmprestimoDto,
    );
    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException(
        'Não foi encontrado um emprestimo com esse Id',
      );
    }
  }

  async remove(id: number) {
    const result = await this.emprestimoRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException(
        'Não foi encontrado um emprestimo com esse Id',
      );
    }
  }
}
