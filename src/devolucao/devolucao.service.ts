import { Injectable } from '@nestjs/common';
import { CreateDevolucaoDto } from './dto/create-devolucao.dto';
import { UpdateDevolucaoDto } from './dto/update-devolucao.dto';

@Injectable()
export class DevolucaoService {
  create(createDevolucaoDto: CreateDevolucaoDto) {
    return 'This action adds a new devolucao';
  }

  findAll() {
    return `This action returns all devolucao`;
  }

  findOne(id: number) {
    return `This action returns a #${id} devolucao`;
  }

  update(id: number, updateDevolucaoDto: UpdateDevolucaoDto) {
    return `This action updates a #${id} devolucao`;
  }

  remove(id: number) {
    return `This action removes a #${id} devolucao`;
  }
}
