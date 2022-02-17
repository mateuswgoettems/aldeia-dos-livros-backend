import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreatePublicacaoDto } from './dto/create-publicacao.dto';
import { UpdatePublicacaoDto } from './dto/update-publicacao.dto';
import { PublicacaoRepository } from './publicacao.repository';

@Injectable()
export class PublicacaoService {
  constructor(
    @InjectRepository(PublicacaoRepository)
    private publicacaoRepository: PublicacaoRepository,
  ) {}

  create(createPublicacaoDto: CreatePublicacaoDto) {
    return this.publicacaoRepository.createPublicacao(createPublicacaoDto);
  }

  async findAll() {
    const publicacao = await this.publicacaoRepository.find();

    if (publicacao.length === 0)
      throw new NotFoundException('Não existe nenhuma publicacao cadastrada');

    return publicacao;
  }

  async findOne(id: number) {
    const publicacao = await this.publicacaoRepository.findOne({ id: id });

    if (!publicacao)
      throw new NotFoundException(`Não existe uma publicacao com o Id ${id}`);

    return publicacao;
  }

  async update(id: number, updatePublicacaoDto: UpdatePublicacaoDto) {
    const result = await this.publicacaoRepository.update(
      { id },
      updatePublicacaoDto,
    );

    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException('Publicacao não encontrada');
    }
  }

  async remove(id: number) {
    const result = await this.publicacaoRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException(
        'Não foi possivel encontrar uma publicacao com esse ID',
      );
    }
  }
}
