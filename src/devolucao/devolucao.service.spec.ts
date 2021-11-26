import { Test, TestingModule } from '@nestjs/testing';
import { DevolucaoService } from './devolucao.service';

describe('DevolucaoService', () => {
  let service: DevolucaoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DevolucaoService],
    }).compile();

    service = module.get<DevolucaoService>(DevolucaoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
