import { Injectable } from '@nestjs/common';

@Injectable()
export class ApiService {
  findAll() {
    return `This action returns all api`;
  }

  findOne(id: number) {
    return `This action returns a #${id} api`;
  }

  remove(id: number) {
    return `This action removes a #${id} api`;
  }
}
