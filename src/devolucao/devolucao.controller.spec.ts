import { Test, TestingModule } from '@nestjs/testing';
import { DevolucaoController } from './devolucao.controller';
import { DevolucaoService } from './devolucao.service';

describe('DevolucaoController', () => {
  let controller: DevolucaoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DevolucaoController],
      providers: [DevolucaoService],
    }).compile();

    controller = module.get<DevolucaoController>(DevolucaoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
