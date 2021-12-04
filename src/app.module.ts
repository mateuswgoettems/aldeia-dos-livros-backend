import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TipoUsuarioModule } from './tipo-usuario/tipo-usuario.module';
import { UsuarioModule } from './usuario/usuario.module';
import { TipoPublicacaoModule } from './tipo-publicacao/tipo-publicacao.module';
import { PublicacaoModule } from './publicacao/publicacao.module';
import { AutorModule } from './autor/autor.module';
import { ExemplarModule } from './exemplar/exemplar.module';
import { OperadorModule } from './operador/operador.module';
import { EmprestimoModule } from './emprestimo/emprestimo.module';
import { DevolucaoModule } from './devolucao/devolucao.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmPgConfig } from 'configs/typeorm.config';
import { ApiModule } from './api/api.module';

@Module({
	imports: [
		TipoUsuarioModule,
		UsuarioModule,
		TipoPublicacaoModule,
		PublicacaoModule,
		AutorModule,
		ExemplarModule,
		OperadorModule,
		EmprestimoModule,
		DevolucaoModule,
		TypeOrmModule.forRoot(typeOrmPgConfig),
		ApiModule,
	],
	controllers: [AppController],
	providers: [AppService],
})
export class AppModule { }
