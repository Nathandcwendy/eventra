/**
 * Vitest test setup file.
 * Derives an isolated `eventra_test` MySQL connection from local .env credentials
 * (never touching the main `eventra` dev database) and keeps Cloudinary unset by default.
 */

import dotenv from 'dotenv';

dotenv.config();

function resolveTestDatabaseUrl(): string {
  const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!base) {
    return 'mysql://root@localhost:3306/eventra_test';
  }
  try {
    const url = new URL(base);
    url.pathname = '/eventra_test';
    return url.toString();
  } catch {
    return 'mysql://root@localhost:3306/eventra_test';
  }
}

process.env.NODE_ENV = 'test';
process.env.PORT = '4001';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.DATABASE_URL = resolveTestDatabaseUrl();
process.env.JWT_SECRET = 'test-only-jwt-secret-key-do-not-use-in-prod';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLOUDINARY_CLOUD_NAME = '';
process.env.CLOUDINARY_API_KEY = '';
process.env.CLOUDINARY_API_SECRET = '';
