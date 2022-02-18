import { createMemDB } from 'src/utils/testing/createMemDB';
import { Connection } from 'typeorm';
import { TipoPublicacao } from './entities/tipo-publicacao.entity';
import { TipoPublicacaoRepository } from './tipo-publicacao.repository';
import { TipoPublicacaoService } from './tipo-publicacao.service';

describe('TipoPublicacaoService', () => {
  let db: Connection;
  let tipoPublicacaoService: TipoPublicacaoService;
  let tipoPublicacaoRepository: TipoPublicacaoRepository;

  beforeAll(async () => {
    db = await createMemDB([TipoPublicacao]);
    tipoPublicacaoRepository = await db.getCustomRepository(
      TipoPublicacaoRepository,
    );
    tipoPublicacaoService = new TipoPublicacaoService(tipoPublicacaoRepository);
  });

  afterAll(async () => await db.close());

  it('should be defined', () => {
    expect(tipoPublicacaoService).toBeDefined();
  });
});
