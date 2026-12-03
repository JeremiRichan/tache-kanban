/**
 * Échoue immédiatement au démarrage si l'environnement est mal configuré,
 * plutôt que de laisser un PORT invalide ou un DATABASE_URL manquant
 * provoquer une erreur à l'exécution.
 */
export function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  const rawPort = config.PORT ?? '3001';
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535 (received "${rawPort}").`);
  }

  const rawDatabaseUrl = config.DATABASE_URL;
  const databaseUrl = typeof rawDatabaseUrl === 'string' ? rawDatabaseUrl.trim() : '';

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required. Copy apps/api/.env.example to apps/api/.env.');
  }

  if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string (postgresql://...).');
  }

  const corsOrigin = config.CORS_ORIGIN ?? 'http://localhost:3000';

  if (typeof corsOrigin !== 'string' || corsOrigin.trim().length === 0) {
    throw new Error('CORS_ORIGIN must contain at least one allowed origin.');
  }

  return { ...config, PORT: port, DATABASE_URL: databaseUrl, CORS_ORIGIN: corsOrigin.trim() };
}
