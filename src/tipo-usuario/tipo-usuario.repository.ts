import { HttpException, HttpStatus } from '@nestjs/common';
import { EntityRepository, Repository } from 'typeorm';
import { CreateTipoUsuarioDto } from './dto/create-tipo-usuario.dto';
import { TipoUsuario } from './entities/tipo-usuario.entity';

@EntityRepository(TipoUsuario)
export class TipoUsuarioRepository extends Repository<TipoUsuario> {
  async createTipoUsuario(
    createTipoUsuario: CreateTipoUsuarioDto,
  ): Promise<TipoUsuario> {
    const { descricao } = createTipoUsuario;

    const tipoUsuario = this.create();

    tipoUsuario.descricao = descricao;

    if (descricao === 'usuario') {
      tipoUsuario.qtd_dias_emprestimo = 7;
    } else if (tipoUsuario.descricao === 'admin') {
      tipoUsuario.qtd_dias_emprestimo = 30;
    } else {
      tipoUsuario.qtd_dias_emprestimo = 14;
    }

    try {
      await tipoUsuario.save();
      return tipoUsuario;
    } catch (error) {
      throw new HttpException(
        `Erro ao gravar no banco de dados, erro:${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
