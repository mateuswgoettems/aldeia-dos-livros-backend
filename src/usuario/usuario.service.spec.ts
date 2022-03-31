import { TipoUsuario } from '../tipo-usuario/entities/tipo-usuario.entity';
import { createMemDB } from '../utils/testing/createMemDB';
import { Connection } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsuarioRepository } from './usuario.repository';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { TipoUsuarioRepository } from '../tipo-usuario/tipo-usuario.repository';
import { TipoUsuarioService } from '../tipo-usuario/tipo-usuario.service';

describe('UsuarioService', () => {
  let usuarioService: UsuarioService;
  let usuarioRepository: UsuarioRepository;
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

  const usuarioComum = new CreateUsuarioDto();
  usuarioComum.email = 'teste@teste.com';
  usuarioComum.cpf = '03403403409';
  usuarioComum.matricula = '0123456789';
  usuarioComum.nome_completo = 'Nome Completasso';
  usuarioComum.usuario = 'usuario.nome';
  usuarioComum.senha = 'UmASenH4F0rT3@3';
  usuarioComum.confirmacao_senha = 'UmASenH4F0rT3@3';
  usuarioComum.profissao = 'DevCansado';
  usuarioComum.sexo = 'M';
  usuarioComum.logradouro = 'Rua dos Alfajor';
  usuarioComum.numero = 230;
  usuarioComum.bairro = 'Bairro do Alfajor';
  usuarioComum.telefone = '02580258098';
  usuarioComum.UF = 'DR';
  usuarioComum.tipo_usuario = tipoUsuarioComum;

  const usuarioPremium = new CreateUsuarioDto();
  usuarioPremium.email = 'teste@teste2.com';
  usuarioPremium.cpf = '03403403403';
  usuarioPremium.matricula = '0123456783';
  usuarioPremium.nome_completo = 'Nome Completasso';
  usuarioPremium.usuario = 'usuario.nomepremium';
  usuarioPremium.senha = 'UmASenH4F0rT3@3';
  usuarioPremium.confirmacao_senha = 'UmASenH4F0rT3@3';
  usuarioPremium.profissao = 'DevCansado';
  usuarioPremium.sexo = 'M';
  usuarioPremium.logradouro = 'Rua dos Alfajor';
  usuarioPremium.numero = 230;
  usuarioPremium.bairro = 'Bairro do Alfajor';
  usuarioPremium.telefone = '02580258098';
  usuarioPremium.UF = 'DR';
  usuarioPremium.tipo_usuario = tipoUsuarioPremium;

  const usuarioAdmin = new CreateUsuarioDto();
  usuarioAdmin.email = 'teste@teste3.com';
  usuarioAdmin.cpf = '03403403402';
  usuarioAdmin.matricula = '0123456782';
  usuarioAdmin.nome_completo = 'Nome Completasso';
  usuarioAdmin.usuario = 'usuario.admin';
  usuarioAdmin.senha = 'UmASenH4F0rT3@3';
  usuarioAdmin.confirmacao_senha = 'UmASenH4F0rT3@3';
  usuarioAdmin.profissao = 'DevCansado';
  usuarioAdmin.sexo = 'M';
  usuarioAdmin.logradouro = 'Rua dos Alfajor';
  usuarioAdmin.numero = 230;
  usuarioAdmin.bairro = 'Bairro do Alfajor';
  usuarioAdmin.telefone = '02580258098';
  usuarioAdmin.UF = 'DR';
  usuarioAdmin.tipo_usuario = tipoUsuarioAdmin;

  beforeAll(async () => {
    db = await createMemDB([Usuario, TipoUsuario]);
    usuarioRepository = await db.getCustomRepository(UsuarioRepository);
    usuarioService = new UsuarioService(usuarioRepository);
    tipoUsuarioRepository = await db.getCustomRepository(TipoUsuarioRepository);
    tipoUsuarioService = new TipoUsuarioService(tipoUsuarioRepository);
  });

  afterAll(() => db.close());

  it('deve ser definido', () => {
    expect(usuarioRepository).toBeDefined();
    expect(usuarioService).toBeDefined();
    expect(tipoUsuarioRepository).toBeDefined();
    expect(tipoUsuarioService).toBeDefined();
  });

  it('Deve criar um novo usuario comum no banco de dados', async () => {
    expect(usuarioRepository.createUsuario).toBeCalled;
  });

  it('Deve criar um usuario premium no banco de dados', () => {
    expect(usuarioRepository.createUsuario).toBeCalled;
  });

  it('Deve criar um usuario admin no banco de dados', () => {
    expect(usuarioRepository.createUsuario).toBeCalled;
  });

  it('Deve retornar todos os usuarios do banco de dados', async () => {
    expect(usuarioService.findAll).toBeCalled;
    expect(await usuarioService.findAll()).toBeInstanceOf(Array);
  });

  it('Deve retornar um usuario comum do banco de dados', async () => {
    expect(usuarioRepository.findOne).toBeCalled;
    await tipoUsuarioRepository.createTipoUsuario(tipoUsuarioComum);
    await usuarioRepository.createUsuario(usuarioComum);
    const user = await usuarioRepository.findOne({
      where: { id: 1 },
      relations: ['tipo_usuario'],
    });

    expect(await usuarioService.findOne(1)).toBeInstanceOf(Usuario);
    expect(user.tipo_usuario.id).toEqual(1);
    expect(user.confirmationToken).not.toEqual(null || undefined);
  });

  it('Deve retornar um usuario premium do banco de dados', async () => {
    expect(usuarioRepository.findOne).toBeCalled;
    await tipoUsuarioRepository.createTipoUsuario(tipoUsuarioPremium);
    await usuarioRepository.createUsuario(usuarioPremium);
    const user = await usuarioRepository.findOne({
      where: { id: 2 },
      relations: ['tipo_usuario'],
    });
    expect(await usuarioRepository.findOne(2)).toBeInstanceOf(Usuario);
    expect(user.tipo_usuario.id).toEqual(2);
    expect(user.confirmationToken).not.toEqual(null || undefined);
  });

  it('Deve retornar um usuario admin do banco de dados', async () => {
    expect(usuarioRepository.findOne).toBeCalled;
    await tipoUsuarioRepository.createTipoUsuario(tipoUsuarioAdmin);
    await usuarioRepository.createUsuario(usuarioAdmin);
    const user = await usuarioRepository.findOne({
      where: { id: 3 },
      relations: ['tipo_usuario'],
    });
    expect(await usuarioService.findOne(3)).toBeInstanceOf(Usuario);
    expect(user.tipo_usuario.id).toEqual(3);
    expect(user.confirmationToken).not.toEqual(null || undefined);
  });

  it('Deve realizar o update de um usuario no banco de dados', async () => {
    const usuarioComumInDB = await usuarioRepository.findOne(1);

    const updatedUsuario = await usuarioRepository.update(
      { id: 1 },
      { profissao: 'DevBemCansado' },
    );
    const newUsuarioComumInDB = await usuarioRepository.findOne(1);

    expect(updatedUsuario.affected).toBeGreaterThanOrEqual(1);
    expect(usuarioComumInDB).not.toEqual(newUsuarioComumInDB);
  });

  it('Deve deletar os usuarios do banco de dados', async () => {
    const usuarioComumInDB = await usuarioRepository.delete(1);
    const usuarioPremiumInDB = await usuarioRepository.delete(2);
    const usuarioAdminInDB = await usuarioRepository.delete(3);

    expect(usuarioComumInDB.affected).not.toEqual(0);
    expect(usuarioComumInDB.affected).toEqual(1);
    expect(usuarioPremiumInDB.affected).not.toEqual(0);
    expect(usuarioPremiumInDB.affected).toEqual(1);
    expect(usuarioAdminInDB.affected).not.toEqual(0);
    expect(usuarioAdminInDB.affected).toEqual(1);
  });
});
