import { Test, TestingModule } from '@nestjs/testing';
import { PublicacaoAutorService } from './publicacao-autor.service';

describe('PublicacaoAutorService', () => {
  let service: PublicacaoAutorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PublicacaoAutorService],
    }).compile();

    service = module.get<PublicacaoAutorService>(PublicacaoAutorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
