/**
 * MySQL connection pool and Drizzle ORM client factory.
 * Centralizes database access over mysql2/promise so all repositories share
 * one managed pool and clean shutdown lifecycle.
 */

import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import * as schema from './schema.js';

export type Database = MySql2Database<typeof schema>;

/**
 * Shared mysql2 connection pool configured from validated DATABASE_URL.
 */
export const pool = mysql.createPool({
  uri: env.DATABASE_URL,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return DATETIME/TIMESTAMP consistently in UTC to prevent timezone drift.
  timezone: 'Z',
  // Required by mysql2 >=3.14 when authenticating against MySQL 8/9 caching_sha2_password
  // over private internal networks (e.g., Railway's private WireGuard network).
  allowPublicKeyRetrieval: true,
});

/**
 * Typed Drizzle ORM instance bound to the shared MySQL pool and Eventra schema.
 */
export const db: Database = drizzle(pool, { schema, mode: 'default' });

/**
 * Executes a lightweight ping query to confirm MySQL connectivity.
 */
export async function checkDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

/**
 * Gracefully drains and closes the MySQL connection pool on process shutdown.
 */
export async function closeDatabasePool(): Promise<void> {
  await pool.end();
}
