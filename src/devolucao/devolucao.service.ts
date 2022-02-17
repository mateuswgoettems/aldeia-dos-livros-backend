import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DevolucaoRepository } from './devolucao.repository';
import { CreateDevolucaoDto } from './dto/create-devolucao.dto';
import { UpdateDevolucaoDto } from './dto/update-devolucao.dto';

@Injectable()
export class DevolucaoService {
  constructor(
    @InjectRepository(DevolucaoRepository)
    private devolucaoRepository: DevolucaoRepository,
  ) {}

  create(createDevolucaoDto: CreateDevolucaoDto) {
    return this.devolucaoRepository.createDevolucao(createDevolucaoDto);
  }

  async findAll() {
    const devolucao = await this.devolucaoRepository.find();

    if (devolucao.length === 0)
      throw new NotFoundException('Não foi encontrado nenhuma devolucao');

    return devolucao;
  }

  async findOne(id: number) {
    const devolucao = await this.devolucaoRepository.findOne(id);

    if (!devolucao)
      throw new NotFoundException(
        'Não foi encontrado nenhuma devolucao com esse Id',
      );

    return devolucao;
  }

  async update(id: number, updateDevolucaoDto: UpdateDevolucaoDto) {
    const result = await this.devolucaoRepository.update(
      { id },
      updateDevolucaoDto,
    );
    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException(
        'Não foi encontrado nenhuma devolucao com esse Id',
      );
    }
  }

  async remove(id: number) {
    const result = await this.devolucaoRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException(
        'Não foi encontrado nenhuma devolucao com esse Id',
      );
    }
  }
}
