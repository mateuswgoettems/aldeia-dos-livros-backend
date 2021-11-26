import { Injectable } from '@nestjs/common';
import { CreateExemplarDto } from './dto/create-exemplar.dto';
import { UpdateExemplarDto } from './dto/update-exemplar.dto';

@Injectable()
export class ExemplarService {
  create(createExemplarDto: CreateExemplarDto) {
    return 'This action adds a new exemplar';
  }

  findAll() {
    return `This action returns all exemplar`;
  }

  findOne(id: number) {
    return `This action returns a #${id} exemplar`;
  }

  update(id: number, updateExemplarDto: UpdateExemplarDto) {
    return `This action updates a #${id} exemplar`;
  }

  remove(id: number) {
    return `This action removes a #${id} exemplar`;
  }
}
