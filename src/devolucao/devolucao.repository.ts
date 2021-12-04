import { InternalServerErrorException } from "@nestjs/common";
import { EntityRepository, Repository } from "typeorm";
import { CreateDevolucaoDto } from "./dto/create-devolucao.dto";
import { Devolucao } from "./entities/devolucao.entity";

@EntityRepository(Devolucao)
export class DevolucaoRepository extends Repository<Devolucao>{
    async createDevolucao(
        createDevolucaoDto: CreateDevolucaoDto
    ):Promise<Devolucao>{
        const {...devolucaoDto} = createDevolucaoDto;
        const devolucao = this.create();

        devolucao.data_devolucao = devolucaoDto.data_devolucao;
        devolucao.hora_devolucao = devolucaoDto.hora_devolucao;
        devolucao.operador = devolucaoDto.operador;
        devolucao.emprestimo = devolucaoDto.emprestimo;

        try{
            await devolucao.save();
            return devolucao;
        }catch(error){
            console.log(error)
            throw new InternalServerErrorException('Não foi possivel gravar a devolução no banco de dados')
        }
    }
}