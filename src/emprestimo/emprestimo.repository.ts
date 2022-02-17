import { EntityRepository, Repository } from 'typeorm';
import { CreateEmprestimoDto } from './dto/create-emprestimo.dto';
import { Emprestimo } from './entities/emprestimo.entity';

@EntityRepository(Emprestimo)
export class EmprestimoRepository extends Repository<Emprestimo> {
  async createEmprestimo(
    createEmprestimoDto: CreateEmprestimoDto,
  ): Promise<Emprestimo> {
    const {
      hora_data_emprestimo,
      data_prevista_devolucao,
      operador,
      exemplar,
      usuario,
    } = createEmprestimoDto;

    const emprestimo = this.create();
    emprestimo.hora_data_emprestimo = hora_data_emprestimo;
    emprestimo.data_prevista_devolucao = data_prevista_devolucao;
    emprestimo.operador = operador;
    emprestimo.exemplar = exemplar;
    emprestimo.usuario = usuario;
    try {
      await emprestimo.save();
      return emprestimo;
    } catch (error) {
      console.log(error);
    }
  }
}
