/**
 * Vitest test setup file.
 * Supplies safe test-only environment variables before modules import env.ts,
 * keeping production/dev startup strictly fail-fast with no hardcoded secrets.
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '4001';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/eventra_test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-do-not-use-in-prod';
process.env.JWT_EXPIRES_IN = '1h';
