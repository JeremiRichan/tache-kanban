import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Kanban API')
    .setDescription('API REST du mini tableau Kanban (test technique).')
    .setVersion('1.0')
    .addTag('tasks')
    .addTag('users')
    .addTag('health')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);

  Logger.log(`API prête sur http://localhost:${port}/api`, 'Bootstrap');
  Logger.log(`Documentation Swagger sur http://localhost:${port}/docs`, 'Bootstrap');
}

void bootstrap();
