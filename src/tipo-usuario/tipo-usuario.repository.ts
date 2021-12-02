import { InternalServerErrorException } from '@nestjs/common';
import { Entity, EntityRepository, Repository } from 'typeorm';
import { CreateTipoUsuarioDto } from './dto/create-tipo-usuario.dto';
import { TipoUsuario } from './entities/tipo-usuario.entity';

@EntityRepository(TipoUsuario)
export class TipoUsuarioRepository extends Repository<TipoUsuario>{
    async createTipoUsuario(
        createTipoUsuario: CreateTipoUsuarioDto
    ): Promise<TipoUsuario> {
        const { descricao } = createTipoUsuario;

        const tipoUsuario = this.create();

        tipoUsuario.descricao = descricao;

        try{
            await tipoUsuario.save();
            return tipoUsuario;
        }catch(errorCode){
            console.log(errorCode)
            throw new InternalServerErrorException(`Erro ao salvar o tipo de usuario no banco de dados`)
        }
    }
}