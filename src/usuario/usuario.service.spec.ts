import { TipoUsuario } from '../tipo-usuario/entities/tipo-usuario.entity';
import { createMemDB } from '../utils/testing/createMemDB';
import { Connection } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsuarioRepository } from './usuario.repository';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { TipoUsuarioRepository } from '../tipo-usuario/tipo-usuario.repository';
import { TipoUsuarioService } from '../tipo-usuario/tipo-usuario.service';
import { CreateTipoUsuarioDto } from '../tipo-usuario/dto/create-tipo-usuario.dto';

describe('UsuarioService', () => {
  let usuarioService: UsuarioService;
  let usuarioRepository: UsuarioRepository;
  let db: Connection;
  let tipoUsuarioService: TipoUsuarioService;
  let tipoUsuarioRepository: TipoUsuarioRepository;

  beforeAll(async () => {
    db = await createMemDB([Usuario, TipoUsuario]);
    usuarioRepository = await db.getCustomRepository(UsuarioRepository);
    usuarioService = new UsuarioService(usuarioRepository);
    tipoUsuarioRepository = await db.getCustomRepository(TipoUsuarioRepository);
    tipoUsuarioService = new TipoUsuarioService(tipoUsuarioRepository);
  });
  afterAll(async () => db.close());

  it('deve ser definido', () => {
    expect(usuarioRepository).toBeDefined();
    expect(usuarioService).toBeDefined();
  });

  it('Deve criar um novo tipo de usuario comum na base de dados', async () => {
    const tipoUsuario = new CreateTipoUsuarioDto();

    tipoUsuario.descricao = 'usuario';

    const newTipoUsuario = await tipoUsuarioService.create(tipoUsuario);
    expect(newTipoUsuario.id).toBeDefined();

    const newTipoUsuarioInDB = await tipoUsuarioRepository.findOne(
      newTipoUsuario.id,
    );
    expect(newTipoUsuarioInDB.descricao).toBe(tipoUsuario.descricao);
    expect(newTipoUsuarioInDB.qtd_dias_emprestimo).toEqual(7);
  });

  it('deve criar um novo usuario comum na base de dados', async () => {
    const tipo_usuario = new TipoUsuario();
    tipo_usuario.id = 1;
    tipo_usuario.descricao = 'usuario';

    const usuario = new CreateUsuarioDto();
    usuario.email = 'teste@teste.com';
    usuario.cpf = '03403403409';
    usuario.matricula = '0123456789';
    usuario.nome_completo = 'Nome Completasso';
    usuario.usuario = 'usuario.nome';
    usuario.senha = 'umasenhaforte';
    usuario.confirmacao_senha = 'umasenhaforte';
    usuario.profissao = 'DevCansado';
    usuario.sexo = 'M';
    usuario.logradouro = 'Rua dos Alfajor';
    usuario.numero = 230;
    usuario.bairro = 'Bairro do Alfajor';
    usuario.telefone = '02580258098';
    usuario.UF = 'DR';
    usuario.tipo_usuario = tipo_usuario;

    const newUsuario = await usuarioService.create(usuario);
    expect(newUsuario.id).toBeDefined();

    // const newUsuarioInDB = await usuarioService.findOne(newUsuario.id);
    // expect(newUsuario).toEqual(newUsuarioInDB);
  });
});
