import { createClient, type InValue, type InStatement } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

let client: ReturnType<typeof createClient> | undefined;
export function getClient() {
  if (!client) {
    const url = process.env.DATABASE_URL || 'file:./data/remi.db';
    if (process.env.VERCEL && url.startsWith('file:')) throw new Error('Vercel exige DATABASE_URL libsql:// (Turso Free) ; SQLite locale ne persiste pas sur ce serveur.');
    if (url.startsWith('file:')) mkdirSync(dirname(resolve(url.slice(5))), { recursive: true });
    client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  }
  return client;
}
export function getDb() { return drizzle(getClient(), { schema }); }
// Compatibility adapter for existing parameterized queries; batches remain atomic.
class Statement {
  constructor(readonly sql: string, readonly args: InValue[] = []) {}
  bind(...args: InValue[]) { return new Statement(this.sql, args); }
  async all() { const r = await getClient().execute(this as InStatement); return { results: r.rows }; }
  async first<T = Record<string, unknown>>(): Promise<T | null> { return (await this.all()).results[0] as T ?? null; }
  async run() { const r = await getClient().execute(this as InStatement); return { meta: { changes: r.rowsAffected } }; }
}
export const database = {
  prepare: (sql: string) => new Statement(sql),
  batch: (statements: Statement[]) => getClient().batch(statements, 'write'),
};
export const env = { DB: database };
