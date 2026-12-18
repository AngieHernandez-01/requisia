import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

interface DatabaseState {
  pool?: Pool;
  database?: NodePgDatabase<typeof schema>;
}

const globalForDb = globalThis as typeof globalThis & { __requisiaDb?: DatabaseState };
function getState(): DatabaseState {
  if (process.env.NODE_ENV === 'production') return {};
  if (!globalForDb.__requisiaDb) {
    globalForDb.__requisiaDb = {};
  }
  return globalForDb.__requisiaDb;
}
const state: DatabaseState = getState();

function resolvePoolMax(): number {
  const parsed = Number(process.env.PG_POOL_MAX);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 50) return parsed;
  return 5;
}

export function getDatabase(): NodePgDatabase<typeof schema> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required');
  if (!state.database) {
    state.pool = new Pool({
      connectionString,
      max: resolvePoolMax(),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
    state.database = drizzle(state.pool, { schema });
  }
  return state.database;
}

export async function closeDatabase(): Promise<void> {
  if (state.pool) await state.pool.end();
  state.pool = undefined;
  state.database = undefined;
}
