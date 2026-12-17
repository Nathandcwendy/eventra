/**
 * Programmatic Drizzle MySQL migration runner compiled into `dist/db/migrate.js`.
 * Allows production containers (e.g., Railway) to apply SQL migrations using only
 * runtime dependencies without requiring `drizzle-kit` or `tsx` at runtime.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { closeDatabasePool, db } from './connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, '../../drizzle');

async function runMigrations(): Promise<void> {
  console.log(`Applying Drizzle migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.log('Migrations applied successfully.');
}

runMigrations()
  .catch((error: unknown) => {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });
