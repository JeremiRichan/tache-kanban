import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { URL } from 'node:url';

/**
 * Prépare un schéma PostgreSQL isolé pour les tests e2e, puis lance Jest.
 * Le schéma `kanban_test` est recréé à chaque exécution : les données de
 * développement (schéma `public`) ne sont jamais modifiées.
 */
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://kanban:kanban@localhost:5433/kanban?schema=public';

const testUrl = new URL(databaseUrl);
testUrl.searchParams.set('schema', 'kanban_test');

const env = { ...process.env, DATABASE_URL: testUrl.toString() };

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env,
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run('prisma', ['db', 'push', '--force-reset', '--skip-generate']);
run('jest', ['--config', './test/jest-e2e.json', '--runInBand']);
