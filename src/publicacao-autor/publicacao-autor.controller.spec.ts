import { Test, TestingModule } from '@nestjs/testing';
import { PublicacaoAutorController } from './publicacao-autor.controller';
import { PublicacaoAutorService } from './publicacao-autor.service';

describe('PublicacaoAutorController', () => {
  let controller: PublicacaoAutorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicacaoAutorController],
      providers: [PublicacaoAutorService],
    }).compile();

    controller = module.get<PublicacaoAutorController>(PublicacaoAutorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
