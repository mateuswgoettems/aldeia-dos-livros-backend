import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateTipoPublicacaoDto } from './dto/create-tipo-publicacao.dto';
import { UpdateTipoPublicacaoDto } from './dto/update-tipo-publicacao.dto';
import { TipoPublicacaoRepository } from './tipo-publicacao.repository';

@Injectable()
export class TipoPublicacaoService {
  constructor(
    @InjectRepository(TipoPublicacaoRepository)
    private tipoPublicacaoRepository: TipoPublicacaoRepository,
  ) {}

  create(createTipoPublicacaoDto: CreateTipoPublicacaoDto) {
    return this.tipoPublicacaoRepository.createTipoPublicacao(
      createTipoPublicacaoDto,
    );
  }

  async findAll() {
    const user = this.tipoPublicacaoRepository.find();

    if (!user)
      throw new NotFoundException(
        'Não existe nenhum tipo de publicação cadastrada',
      );

    return user;
  }

  async findOne(id: number) {
    const tipoPublicacao = await this.tipoPublicacaoRepository.findOne(id);

    if (!tipoPublicacao)
      throw new NotFoundException('tipo de publicacao não encontrado');

    return tipoPublicacao;
  }

  async update(id: number, updateTipoPublicacaoDto: UpdateTipoPublicacaoDto) {
    const result = await this.tipoPublicacaoRepository.update(
      { id },
      updateTipoPublicacaoDto,
    );
    if (result.affected > 0) {
      return this.findOne(id);
    } else {
      throw new NotFoundException(
        'Não foi encontrado um tipo de publicação com esse ID',
      );
    }
  }

  async remove(id: number) {
    const result = await this.tipoPublicacaoRepository.delete({ id: id });
    if (result.affected === 0) {
      throw new NotFoundException(
        'Não foi encontrado um tipo de publicação com esse ID',
      );
    }
  }
}
