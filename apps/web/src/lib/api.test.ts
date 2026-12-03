import { describe, expect, it } from 'vitest';
import { resolveApiUrl } from './api';

describe('resolveApiUrl', () => {
  it('falls back to the local API when the variable is missing or blank', () => {
    expect(resolveApiUrl(undefined)).toBe('http://localhost:3001/api');
    expect(resolveApiUrl('   ')).toBe('http://localhost:3001/api');
  });

  it('accepts the URL with or without /api and trailing slashes', () => {
    const expectedUrl = 'https://kanban-api.onrender.com/api';

    expect(resolveApiUrl('https://kanban-api.onrender.com')).toBe(expectedUrl);
    expect(resolveApiUrl('https://kanban-api.onrender.com/')).toBe(expectedUrl);
    expect(resolveApiUrl('https://kanban-api.onrender.com/api')).toBe(expectedUrl);
    expect(resolveApiUrl('https://kanban-api.onrender.com/api/')).toBe(expectedUrl);
  });
});
