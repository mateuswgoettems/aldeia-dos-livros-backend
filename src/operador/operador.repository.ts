import { ConflictException, InternalServerErrorException } from "@nestjs/common";
import { EntityRepository, Repository } from "typeorm";
import { CreateOperadorDto } from "./dto/create-operador.dto";
import { Operador } from "./entities/operador.entity";
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@EntityRepository(Operador)
export class OperadorRepository extends Repository<Operador>{
    async createOperador(
        createOperadorDto: CreateOperadorDto
    ): Promise<Operador> {
        const { ...operadorDto } = createOperadorDto
        const operador = this.create();

        operador.nome_completo = operadorDto.nome_completo;
        operador.nome_usuario = operadorDto.nome_usuario;
        operador.email = operadorDto.email;
        operador.confirmationToken = crypto.randomBytes(32).toString('hex');
        operador.salt = await bcrypt.genSalt();
        operador.senha = await this.hashPassword(operadorDto.senha, operador.salt);
        operador.confirmacao_senha = await this.hashPassword(operadorDto.confirmacao_senha, operador.salt);

        try {
            await operador.save();
            delete operador.salt;
            delete operador.senha;
            delete operador.confirmacao_senha;
            delete operador.confirmationToken;
            return operador;
        } catch (error) {
            if (error.code.toString() === '23505') {
                throw new ConflictException('Já existe um operador com esse email')
            } else {
                throw new InternalServerErrorException('Não foi possivel salvar o Operador no banco de dados')
            }

        }

    }

    private async hashPassword(password: string, salt: string): Promise<string> {
        return bcrypt.hash(password, salt);
    }
}