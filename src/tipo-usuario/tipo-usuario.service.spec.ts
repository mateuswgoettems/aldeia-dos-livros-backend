// import { Test, TestingModule } from '@nestjs/testing';
import { createMemDB } from '../utils/testing/createMemDB';
import { Connection } from 'typeorm';
import { TipoUsuario } from './entities/tipo-usuario.entity';
import { TipoUsuarioRepository } from './tipo-usuario.repository';
import { TipoUsuarioService } from './tipo-usuario.service';
import { Usuario } from '../usuario/entities/usuario.entity';

describe('TipoUsuarioService', () => {
  let db: Connection;
  let tipoUsuarioService: TipoUsuarioService;
  let tipoUsuarioRepository: TipoUsuarioRepository;

  const tipoUsuarioComum = new TipoUsuario();
  tipoUsuarioComum.id = 1;
  tipoUsuarioComum.descricao = 'usuario';

  const tipoUsuarioPremium = new TipoUsuario();
  tipoUsuarioPremium.id = 2;
  tipoUsuarioPremium.descricao = 'premium';

  const tipoUsuarioAdmin = new TipoUsuario();
  tipoUsuarioAdmin.id = 3;
  tipoUsuarioAdmin.descricao = 'admin';

  beforeAll(async () => {
    db = await createMemDB([TipoUsuario, Usuario]);
    tipoUsuarioRepository = await db.getCustomRepository(TipoUsuarioRepository);
    tipoUsuarioService = new TipoUsuarioService(tipoUsuarioRepository);
  });

  afterAll(async () => await db.close());

  it('deve ser definido', () => {
    expect(tipoUsuarioService).toBeDefined();
    expect(tipoUsuarioRepository).toBeDefined();
  });

  it('Deve criar um novo tipo de usuario comum na base de dados', async () => {
    const newTipoUsuario = await tipoUsuarioRepository.createTipoUsuario(
      tipoUsuarioComum,
    );
    expect(newTipoUsuario.id).toBeDefined();

    const newTipoUsuarioInDB = await tipoUsuarioRepository.findOne(
      newTipoUsuario.id,
    );
    expect(newTipoUsuarioInDB.descricao).toBe(tipoUsuarioComum.descricao);
    expect(newTipoUsuarioInDB.qtd_dias_emprestimo).toEqual(7);
  });

  it('Deve criar um novo tipo de usuario premium na base de dados', async () => {
    const newTipoUsuario = await tipoUsuarioRepository.createTipoUsuario(
      tipoUsuarioPremium,
    );
    expect(newTipoUsuario.id).toBeDefined();

    const newTipoUsuarioInDB = await tipoUsuarioRepository.findOne(
      newTipoUsuario.id,
    );
    expect(newTipoUsuarioInDB.descricao).toBe(tipoUsuarioPremium.descricao);
    expect(newTipoUsuarioInDB.qtd_dias_emprestimo).toEqual(14);
  });

  it('Deve criar um novo tipo de usuario admin na base de dados', async () => {
    const newTipoUsuario = await tipoUsuarioRepository.createTipoUsuario(
      tipoUsuarioAdmin,
    );
    expect(newTipoUsuario.id).toBeDefined();

    const newTipoUsuarioInDB = await tipoUsuarioRepository.findOne(
      newTipoUsuario.id,
    );
    expect(newTipoUsuarioInDB.descricao).toBe(tipoUsuarioAdmin.descricao);
    expect(newTipoUsuarioInDB.qtd_dias_emprestimo).toEqual(30);
  });

  it('deve retornar todos os tipos de usuario do banco de dados', async () => {
    const todosUsuarios: Array<TipoUsuario> =
      await tipoUsuarioRepository.find();

    expect(todosUsuarios).toBeDefined();
    expect(todosUsuarios.length).toBeGreaterThanOrEqual(2);
  });

  it('deve retornar um usuário comum do banco de dados', async () => {
    const umTipoUsuario: TipoUsuario = await tipoUsuarioRepository.findOne(1);

    expect(umTipoUsuario.descricao).toEqual('usuario');
    expect(umTipoUsuario.qtd_dias_emprestimo).toEqual(7);
    expect(umTipoUsuario.descricao).not.toEqual('admin');
    expect(umTipoUsuario.descricao).not.toEqual('premium');
  });

  it('deve retornar um usuário premium do banco de dados', async () => {
    const umTipoUsuario: TipoUsuario = await tipoUsuarioRepository.findOne(2);

    expect(umTipoUsuario.descricao).toEqual('premium');
    expect(umTipoUsuario.qtd_dias_emprestimo).toEqual(14);
    expect(umTipoUsuario.descricao).not.toEqual('usuario');
    expect(umTipoUsuario.descricao).not.toEqual('admin');
  });

  it('deve retornar um usuário admin do banco de dados', async () => {
    const umTipoUsuario: TipoUsuario = await tipoUsuarioRepository.findOne(3);

    expect(umTipoUsuario.descricao).toEqual('admin');
    expect(umTipoUsuario.qtd_dias_emprestimo).toEqual(30);
    expect(umTipoUsuario.descricao).not.toEqual('usuario');
    expect(umTipoUsuario.descricao).not.toEqual('premium');
  });

  it('deve realizar o update de um tipo de usuario no banco de dados', async () => {
    const tipoUsuarioComum = await tipoUsuarioRepository.findOne(1);
    const tipoUsuarioPremium = await tipoUsuarioRepository.findOne(2);
    const tipoUsuarioAdmin = await tipoUsuarioRepository.findOne(3);

    await tipoUsuarioRepository.update({ id: 1 }, { qtd_dias_emprestimo: 8 });
    const newTipoUsuarioComum = await tipoUsuarioRepository.findOne(1);

    await tipoUsuarioRepository.update({ id: 2 }, { qtd_dias_emprestimo: 15 });
    const newTipoUsuarioPremium = await tipoUsuarioRepository.findOne(2);

    await tipoUsuarioRepository.update({ id: 3 }, { qtd_dias_emprestimo: 31 });
    const newTipoUsuarioAdmin = await tipoUsuarioRepository.findOne(3);

    expect(tipoUsuarioComum).not.toEqual(newTipoUsuarioComum);
    expect(tipoUsuarioPremium).not.toEqual(newTipoUsuarioPremium);
    expect(tipoUsuarioAdmin).not.toEqual(newTipoUsuarioAdmin);
  });

  it('deve realizar o delete de um tipo de usuario no banco de dados', async () => {
    const tipoUsuarioComum = await tipoUsuarioRepository.delete(1);
    const tipoUsuarioPremium = await tipoUsuarioRepository.delete(2);
    const tipoUsuarioAdmin = await tipoUsuarioRepository.delete(3);

    expect(tipoUsuarioComum.affected).toEqual(1);
    expect(tipoUsuarioPremium.affected).toEqual(1);
    expect(tipoUsuarioAdmin.affected).toEqual(1);
  });
});
