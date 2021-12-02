import { EntityRepository, Repository } from "typeorm";
import { InternalServerErrorException } from '@nestjs/common';
import { Publicacao } from "./entities/publicacao.entity";
import { CreatePublicacaoDto } from "./dto/create-publicacao.dto";

@EntityRepository(Publicacao)
export class PublicacaoRepository extends Repository<Publicacao>{
    async createPublicacao(
        createPublicacaoDto: CreatePublicacaoDto
    ): Promise<Publicacao> {
        const { titulo, ano_publicacao, isbn, edicao, editora } = createPublicacaoDto;

        const publicacao = this.create();
        publicacao.titulo = titulo;
        publicacao.ano_publicacao = ano_publicacao;
        publicacao.isbn = isbn;
        publicacao.edicao = edicao;
        publicacao.editora = editora;

        try{
            await publicacao.save();
            return publicacao;
        }catch(error){
            console.log(error)
        }
    }
}
