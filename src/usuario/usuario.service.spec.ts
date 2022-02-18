import { TipoUsuario } from '../tipo-usuario/entities/tipo-usuario.entity';
import { createMemDB } from '../utils/testing/createMemDB';
import { Connection } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsuarioRepository } from './usuario.repository';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { TipoUsuarioRepository } from '../tipo-usuario/tipo-usuario.repository';
import { TipoUsuarioService } from '../tipo-usuario/tipo-usuario.service';
import { BadRequestException, ConflictException } from '@nestjs/common';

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
  usuarioComum.senha = 'umasenhaforte';
  usuarioComum.confirmacao_senha = 'umasenhaforte';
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
  usuarioPremium.senha = 'umasenhaforte';
  usuarioPremium.confirmacao_senha = 'umasenhaforte';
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
  usuarioAdmin.senha = 'umasenhaforte';
  usuarioAdmin.confirmacao_senha = 'umasenhaforte';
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

  afterAll(async () => await db.close());

  it('deve ser definido', () => {
    expect(usuarioRepository).toBeDefined();
    expect(usuarioService).toBeDefined();
    expect(tipoUsuarioRepository).toBeDefined();
    expect(tipoUsuarioService).toBeDefined();
  });

  // it('deve criar um novo usuario comum na base de dados', async () => {
  //   const newUsuario = await usuarioService.create(usuarioComum);
  //   expect(newUsuario.id).toBeDefined();
  // });

  // it('deve criar um novo usuario premium na base de dados', async () => {
  //   const newUsuario = await usuarioService.create(usuarioPremium);
  //   expect(newUsuario.id).toBeDefined();
  // });

  // it('deve criar um novo usuario admin na base de dados', async () => {
  //   const newUsuario = await usuarioService.create(usuarioAdmin);
  //   expect(newUsuario.id).toBeDefined();
  // });

  it('deve lancar um bad request caso não exista esse tipo de usuario', async () => {
    expect(usuarioRepository.createUsuario(usuarioComum)).rejects.toThrow(
      BadRequestException,
    );

    expect(usuarioRepository.createUsuario(usuarioPremium)).rejects.toThrow(
      BadRequestException,
    );

    expect(usuarioRepository.createUsuario(usuarioAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('deve lançar um erro caso o email já esteja em uso', async () => {
    expect(usuarioRepository.createUsuario(usuarioComum)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioPremium)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioAdmin)).rejects.toThrow(
      ConflictException,
    );
  });

  it('deve lançar um erro caso o CPF já esteja em uso', async () => {
    expect(usuarioRepository.createUsuario(usuarioComum)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioPremium)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioAdmin)).rejects.toThrow(
      ConflictException,
    );
  });

  it('deve lançar um erro caso a matrícula já esteja em uso', async () => {
    expect(usuarioRepository.createUsuario(usuarioComum)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioPremium)).rejects.toThrow(
      ConflictException,
    );

    expect(usuarioRepository.createUsuario(usuarioAdmin)).rejects.toThrow(
      ConflictException,
    );
  });
});
