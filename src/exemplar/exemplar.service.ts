import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateExemplarDto } from './dto/create-exemplar.dto';
import { UpdateExemplarDto } from './dto/update-exemplar.dto';
import { ExemplarRepository } from './exemplar.repository';

@Injectable()
export class ExemplarService {
  constructor(
    @InjectRepository(ExemplarRepository)
    private exemplarRepository: ExemplarRepository,
  ) {}

  create(createExemplarDto: CreateExemplarDto) {
    return this.exemplarRepository.createExemplar(createExemplarDto);
  }

  async findAll() {
    const exemplar = await this.exemplarRepository.find({
      relations: ['publicacao'],
    });
    if (exemplar.length === 0)
      throw new NotFoundException('Não existe nenhuma publicação cadastrada');

    return exemplar;
  }

  async findOne(id: number) {
    const exemplar = await this.exemplarRepository.findOne(id, {
      relations: ['publicacao'],
    });

    if (!exemplar)
      throw new NotFoundException(
        'Não foi encontrado nenhum exemplar com esse Id',
      );

    return exemplar;
  }

  async update(id: number, updateExemplarDto: UpdateExemplarDto) {
    const result = await this.exemplarRepository.update(
      { id },
      updateExemplarDto,
    );
    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException('Não foi encontrado um exemplar com esse ID');
    }
  }

  async remove(id: number) {
    const result = await this.exemplarRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException('Não foi encontrado um Exemplar com esse ID');
    }
  }
}
