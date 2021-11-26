import { Test, TestingModule } from '@nestjs/testing';
import { TipoPublicacaoController } from './tipo-publicacao.controller';
import { TipoPublicacaoService } from './tipo-publicacao.service';

describe('TipoPublicacaoController', () => {
  let controller: TipoPublicacaoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TipoPublicacaoController],
      providers: [TipoPublicacaoService],
    }).compile();

    controller = module.get<TipoPublicacaoController>(TipoPublicacaoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
