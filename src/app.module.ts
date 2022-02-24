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
import { ApiModule } from './api/api.module';
import { ConfigModule, ConfigService } from '@nestjs/config';

const ENV = process.env.NODE_ENV;

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: !ENV ? `.env` : `.env.${ENV}`,
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWD'),
        database: configService.get<string>('DATABASE'),
        entities: [__dirname + '/../**/*.entity.{js,ts}'],
        synchronize: true,
        dropSchema: ENV === 'test' || ENV === 'development' ? true : false,
      }),
      inject: [ConfigService],
    }),
    TipoUsuarioModule,
    UsuarioModule,
    TipoPublicacaoModule,
    PublicacaoModule,
    AutorModule,
    ExemplarModule,
    OperadorModule,
    EmprestimoModule,
    DevolucaoModule,
    ApiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
