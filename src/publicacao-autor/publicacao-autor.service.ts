import { Injectable } from '@nestjs/common';
import { CreatePublicacaoAutorDto } from './dto/create-publicacao-autor.dto';
import { UpdatePublicacaoAutorDto } from './dto/update-publicacao-autor.dto';

@Injectable()
export class PublicacaoAutorService {
  create(createPublicacaoAutorDto: CreatePublicacaoAutorDto) {
    return 'This action adds a new publicacaoAutor';
  }

  findAll() {
    return `This action returns all publicacaoAutor`;
  }

  findOne(id: number) {
    return `This action returns a #${id} publicacaoAutor`;
  }

  update(id: number, updatePublicacaoAutorDto: UpdatePublicacaoAutorDto) {
    return `This action updates a #${id} publicacaoAutor`;
  }

  remove(id: number) {
    return `This action removes a #${id} publicacaoAutor`;
  }
}
