import { Injectable } from '@nestjs/common';
import { CreateOperadorDto } from './dto/create-operador.dto';
import { UpdateOperadorDto } from './dto/update-operador.dto';

@Injectable()
export class OperadorService {
  create(createOperadorDto: CreateOperadorDto) {
    return 'This action adds a new operador';
  }

  findAll() {
    return `This action returns all operador`;
  }

  findOne(id: number) {
    return `This action returns a #${id} operador`;
  }

  update(id: number, updateOperadorDto: UpdateOperadorDto) {
    return `This action updates a #${id} operador`;
  }

  remove(id: number) {
    return `This action removes a #${id} operador`;
  }
}
