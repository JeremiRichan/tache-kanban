import { parseCorsOrigins } from './app.setup';

describe('parseCorsOrigins', () => {
  it('defaults to the local Next.js origin', () => {
    expect(parseCorsOrigins()).toEqual(['http://localhost:3000']);
  });

  it('splits, trims and drops trailing slashes so browser origins match', () => {
    const origins = parseCorsOrigins(' https://kanban.vercel.app/ , http://localhost:3000 ');

    expect(origins).toEqual(['https://kanban.vercel.app', 'http://localhost:3000']);
  });

  it('ignores empty entries', () => {
    expect(parseCorsOrigins('https://kanban.vercel.app,,')).toEqual(['https://kanban.vercel.app']);
  });
});
