/**
 * Express application factory.
 * Wires core security middleware, JSON parsing, health check, and centralized
 * error handling. Domain routes will be mounted here after Gate 4 approval.
 */

import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { NotFoundError } from './errors/AppError.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiV1Router } from './routes/index.js';

/**
 * Creates and configures the Express application instance.
 * Exported as a factory so Supertest can test the app without binding a network port.
 */
export function createApp(): Express {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const frontendDistDir = env.FRONTEND_DIST_DIR ? path.resolve(env.FRONTEND_DIST_DIR) : '';
  const shouldServeFrontend =
    Boolean(frontendDistDir) && fs.existsSync(path.join(frontendDistDir, 'index.html'));

  app.use(
    helmet(
      shouldServeFrontend
        ? {
            contentSecurityPolicy: {
              directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
                imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
                connectSrc: ["'self'", 'https:'],
              },
            },
          }
        : undefined,
    ),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  /** Basic liveness check to verify the API server is running. */
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'eventra-backend',
    });
  });

  app.use('/api/v1', apiV1Router);

  // When running in combined single-service deployment mode (ADR-021 addendum),
  // serve prebuilt Vite SPA assets and fall back to index.html for client-side routes.
  if (shouldServeFrontend) {
    app.use(
      express.static(frontendDistDir, {
        index: false,
        maxAge: '1y',
        immutable: true,
      }),
    );

    app.get(/^\/(?!api(?:\/|$)).*/, (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(frontendDistDir, 'index.html'));
    });
  }

  // Forward unmatched routes to the centralized error handler as 404 NotFoundError.
  app.use((req: Request, _res: Response, next) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
  });

  app.use(errorHandler);

  return app;
}
