import { Module } from '@nestjs/common';
import { TipoUsuarioService } from './tipo-usuario.service';
import { TipoUsuarioController } from './tipo-usuario.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoUsuarioRepository } from './tipo-usuario.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TipoUsuarioRepository
    ])
  ],
  controllers: [TipoUsuarioController],
  providers: [TipoUsuarioService]
})
export class TipoUsuarioModule {}
