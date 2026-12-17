/**
 * HTTP server bootstrap entry point.
 * Loads validated environment configuration, verifies MySQL connectivity,
 * and handles graceful shutdown for the HTTP server and DB connection pool.
 */

import { createApp } from './app.js';
import { env } from './config/env.js';
import { checkDatabaseConnection, closeDatabasePool } from './db/connection.js';

async function startServer(): Promise<void> {
  await checkDatabaseConnection();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`Eventra backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}; shutting down Eventra backend...`);
    server.close(async () => {
      await closeDatabasePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start Eventra backend:', error);
  process.exit(1);
});
