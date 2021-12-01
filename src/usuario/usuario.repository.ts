import { EntityRepository, Repository } from "typeorm";
import { CreateUsuarioDto } from "./dto/create-usuario.dto";
import { Usuario } from "./entities/usuario.entity";
import { InternalServerErrorException } from '@nestjs/common';

