import { INestApplication, ValidationPipe } from '@nestjs/common';

/**
 * Centralise la configuration HTTP au démarrage afin que l'application réelle
 * (`main.ts`) et les tests e2e se comportent exactement de la même façon.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // supprime les propriétés inconnues au lieu de les enregistrer
      forbidNonWhitelisted: true, // renvoie un 400 lisible si le client envoie des clés inconnues
      transform: true, // instancie les DTO et convertit les paramètres de requête
      // Les conversions implicites masquent les valeurs invalides (ex. `unassigned=maybe`).
      // Les DTO font leurs conversions explicitement avec @Transform.
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    // `origin: true` renvoie l'origine de la requête, ce qui correspond à « * » en CORS.
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  return app;
}
