import pg from 'pg';

const { Pool } = pg;

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Не задана переменная окружения DATABASE_URL');
  }
  return new Pool({ connectionString });
}

export const pool = process.env.DATABASE_URL ? createPool() : null;
