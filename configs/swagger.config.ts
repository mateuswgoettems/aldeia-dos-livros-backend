import { DocumentBuilder } from '@nestjs/swagger';

export const swaggerConfig = new DocumentBuilder()
    .setTitle('API Livraria')
    .setDescription('API Livraria, Mateus Welter')
    .setVersion('1.0')
    // .addBearerAuth()
    .build()