import { EntityRepository, Repository } from "typeorm";
import { CreateAutorDto } from "./dto/create-autor.dto";
import { Autor } from "./entities/autor.entity";
import { InternalServerErrorException } from '@nestjs/common';

@EntityRepository(Autor)
export class AutorRepository extends Repository<Autor>{
    async createAutor(
        createAutorDto: CreateAutorDto
    ):Promise<Autor>{
        const { name } =  createAutorDto;
        const autor = this.create();

        autor.name = name;

        try {
            await autor.save();
            return autor;
        }catch(error){
            throw new InternalServerErrorException(
                'Erro ao salvar o autor no banco de dados'
            );
        }
    }
    
}