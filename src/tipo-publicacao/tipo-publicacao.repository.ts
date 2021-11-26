import { EntityRepository, Repository } from "typeorm";
import { TipoPublicacao } from "./entities/tipo-publicacao.entity";
import { CreateTipoPublicacaoDto } from "./dto/create-tipo-publicacao.dto";
import { InternalServerErrorException } from "@nestjs/common";

@EntityRepository(TipoPublicacao)
export class TipoPublicacaoRepository extends Repository<TipoPublicacao>{
    async createTipoPublicacao(
        createTipoPublicacaoDto: CreateTipoPublicacaoDto
    ): Promise<TipoPublicacao> {
        const { descricao } = createTipoPublicacaoDto;

        const tipoPublicacao = this.create();
        tipoPublicacao.descricao = descricao;

        try {
            await tipoPublicacao.save();
            return tipoPublicacao;
        }catch(error){
            throw new InternalServerErrorException(
                `Não foi possivel salvar o tipo de publicação no banco de dados. Erro: ${error}`
            )
        }
    }
}