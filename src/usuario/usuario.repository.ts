import { EntityRepository, Repository } from 'typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@EntityRepository(Usuario)
export class UsuarioRepository extends Repository<Usuario> {
  async createUsuario(createUsuario: CreateUsuarioDto): Promise<Usuario> {
    const {
      email,
      cpf,
      matricula,
      nome_completo,
      usuario,
      senha,
      confirmacao_senha,
      profissao,
      sexo,
      logradouro,
      numero,
      bairro,
      UF,
      telefone,
      tipo_usuario,
    } = createUsuario;

    const user = this.create();

    user.email = email;
    user.cpf = cpf;
    user.matricula = matricula;
    user.nome_completo = nome_completo;
    user.usuario = usuario;
    user.confirmacao_senha = confirmacao_senha;
    user.profissao = profissao;
    user.sexo = sexo;
    user.logradouro = logradouro;
    user.numero = numero;
    user.bairro = bairro;
    user.telefone = telefone;
    user.UF = UF;
    user.tipo_usuario = tipo_usuario;

    user.confirmationToken = crypto.randomBytes(32).toString('hex');
    user.salt = await bcrypt.genSalt();
    user.senha = await this.hashPassword(senha, user.salt);
    user.confirmacao_senha = await this.hashPassword(
      confirmacao_senha,
      user.salt,
    );

    try {
      await user.save();
      delete user.senha;
      delete user.confirmacao_senha;
      return user;
    } catch (errorCode) {
      if (
        errorCode.code.toString() == '23505' &&
        errorCode.detail.includes('cpf')
      ) {
        throw new ConflictException('CPF já esta em Uso');
      } else if (
        errorCode.code.toString() == '23505' &&
        errorCode.detail.includes('email')
      ) {
        throw new ConflictException('Email já está em uso');
      } else if (
        errorCode.code.toString() == '23505' &&
        errorCode.detail.includes('matricula')
      ) {
        throw new ConflictException('Matricula ja está em uso');
      } else if (
        errorCode.code.toString() == '23505' &&
        errorCode.detail.includes('usuario')
      ) {
        throw new ConflictException('usuario ja está em uso');
      } else if (
        errorCode.code.toString() === '23503' &&
        errorCode.detail.includes('tipo_usuario')
      ) {
        throw new BadRequestException(
          'Não existe esse tipo de usuário no banco de dados',
        );
      } else {
        throw new InternalServerErrorException(
          `Erro ao salvar o tipo de usuario no banco de dados`,
        );
      }
    }
  }

  private async hashPassword(password: string, salt: string): Promise<string> {
    return bcrypt.hash(password, salt);
  }
}
