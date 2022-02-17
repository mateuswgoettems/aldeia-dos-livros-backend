import { Module } from '@nestjs/common';
import { AutorService } from './autor.service';
import { AutorController } from './autor.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutorRepository } from './autor.repository';

@Module({
  imports: [TypeOrmModule.forFeature([AutorRepository])],
  controllers: [AutorController],
  providers: [AutorService],
})
export class AutorModule {}
