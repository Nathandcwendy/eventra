/**
 * Express application factory.
 * Wires core security middleware, JSON parsing, health check, and centralized
 * error handling. Domain routes will be mounted here after Gate 4 approval.
 */

import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { NotFoundError } from './errors/AppError.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Creates and configures the Express application instance.
 * Exported as a factory so Supertest can test the app without binding a network port.
 */
export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json());

  /** Basic liveness check to verify the API server is running. */
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'eventra-backend',
    });
  });

  // Forward unmatched routes to the centralized error handler as 404 NotFoundError.
  app.use((req: Request, _res: Response, next) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
  });

  app.use(errorHandler);

  return app;
}
