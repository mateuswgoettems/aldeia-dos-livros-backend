import { InternalServerErrorException } from "@nestjs/common";
import { Entity, EntityRepository, Repository } from "typeorm";
import { CreateExemplarDto } from "./dto/create-exemplar.dto";
import { Exemplar } from "./entities/exemplar.entity";

@EntityRepository(Exemplar)
export class ExemplarRepository extends Repository<Exemplar>{
    async createExemplar(
        createExemplarDto: CreateExemplarDto
    ):Promise<Exemplar>{
        const {...exemplarDto } = createExemplarDto;

        const exemplar = this.create();

        exemplar.status = exemplarDto.status;
        exemplar.publicacao = exemplarDto.publicacao;

        try{
            await exemplar.save();
            return exemplar;
        }catch(error){
            throw new InternalServerErrorException('Não foi possivel salvar o exemplar no banco de dados')
        }
    }
}