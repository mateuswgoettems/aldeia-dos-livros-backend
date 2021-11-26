import { Test, TestingModule } from '@nestjs/testing';
import { TipoPublicacaoService } from './tipo-publicacao.service';

describe('TipoPublicacaoService', () => {
  let service: TipoPublicacaoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TipoPublicacaoService],
    }).compile();

    service = module.get<TipoPublicacaoService>(TipoPublicacaoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
