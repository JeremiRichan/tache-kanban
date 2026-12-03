import { validateEnvironment } from './environment.validation';

describe('validateEnvironment', () => {
  const validEnvironment = {
    PORT: '3001',
    DATABASE_URL: 'postgresql://kanban:kanban@localhost:5433/kanban?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
  };

  it('keeps valid values and normalises PORT to a number', () => {
    const config = validateEnvironment(validEnvironment);

    expect(config.PORT).toBe(3001);
    expect(config.DATABASE_URL).toBe(
      'postgresql://kanban:kanban@localhost:5433/kanban?schema=public',
    );
    expect(config.CORS_ORIGIN).toBe('http://localhost:3000');
  });

  it('defaults PORT and CORS_ORIGIN when they are absent', () => {
    const config = validateEnvironment({
      DATABASE_URL: 'postgresql://kanban:kanban@localhost:5433/kanban?schema=public',
    });

    expect(config.PORT).toBe(3001);
    expect(config.CORS_ORIGIN).toBe('http://localhost:3000');
  });

  it('rejects an invalid PORT at startup', () => {
    expect(() => validateEnvironment({ ...validEnvironment, PORT: 'abc' })).toThrow(
      /PORT must be an integer/,
    );
  });

  it('rejects a missing DATABASE_URL at startup', () => {
    expect(() => validateEnvironment({ PORT: '3001' })).toThrow(/DATABASE_URL is required/);
  });

  it('rejects a non-PostgreSQL DATABASE_URL at startup', () => {
    expect(() => validateEnvironment({ DATABASE_URL: 'file:./dev.db' })).toThrow(
      /must be a PostgreSQL connection string/,
    );
  });

  it('trims the database URL and CORS origins', () => {
    const config = validateEnvironment({
      DATABASE_URL: '  postgresql://kanban:kanban@localhost:5433/kanban  ',
      CORS_ORIGIN: ' http://localhost:3000 ',
    });

    expect(config.DATABASE_URL).toBe('postgresql://kanban:kanban@localhost:5433/kanban');
    expect(config.CORS_ORIGIN).toBe('http://localhost:3000');
  });
});
