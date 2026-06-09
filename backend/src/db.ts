import { Pool } from 'pg';

declare global {
  var __dbPool__: Pool | undefined;
}

const pool = global.__dbPool__ || new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arisan',
});

global.__dbPool__ = pool;

export default pool;
