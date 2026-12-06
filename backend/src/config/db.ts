/**
 * @file db.ts
 * @description PostgreSQL database client and connection pool initialization using `pg` (node-postgres).
 */
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { env } from './env.js';
// Interpret PostgreSQL timestamps without timezone as UTC.
pg.types.setTypeParser(1114, (value: string) => new Date(`${value}Z`));

const isLocalDb =
    env.DATABASE_URL.includes('localhost') || env.DATABASE_URL.includes('127.0.0.1');

export const db = new Kysely<any>({
    dialect: new PostgresDialect({
        pool: new pg.Pool({
            connectionString: env.DATABASE_URL,
            ssl: !isLocalDb ? { rejectUnauthorized: false } : undefined,
        }),
    })
});