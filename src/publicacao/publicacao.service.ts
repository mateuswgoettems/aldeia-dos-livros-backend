import { Injectable } from '@nestjs/common';
import { CreatePublicacaoDto } from './dto/create-publicacao.dto';
import { UpdatePublicacaoDto } from './dto/update-publicacao.dto';

@Injectable()
export class PublicacaoService {
  create(createPublicacaoDto: CreatePublicacaoDto) {
    return 'This action adds a new publicacao';
  }

  findAll() {
    return `This action returns all publicacao`;
  }

  findOne(id: number) {
    return `This action returns a #${id} publicacao`;
  }

  update(id: number, updatePublicacaoDto: UpdatePublicacaoDto) {
    return `This action updates a #${id} publicacao`;
  }

  remove(id: number) {
    return `This action removes a #${id} publicacao`;
  }
}
