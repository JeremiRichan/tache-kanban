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

  const allowedOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);

  app.enableCors({
    // `origin: true` renvoie l'origine de la requête, ce qui correspond à « * » en CORS.
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  return app;
}

/**
 * Le navigateur envoie l'en-tête Origin sans slash final (`https://app.vercel.app`).
 * Une valeur copiée depuis la barre d'adresse (`https://app.vercel.app/`) bloquerait
 * donc toutes les requêtes : on normalise avant de comparer.
 */
export function parseCorsOrigins(rawOrigins = 'http://localhost:3000'): string[] {
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}
