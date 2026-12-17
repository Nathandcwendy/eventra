/**
 * Centralized Express error-handling middleware (ADR-005).
 * Converts Zod validation errors, domain AppErrors, and unexpected failures
 * into a single consistent JSON error envelope without leaking stack traces.
 */

import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Formats operational and unexpected errors into a standard JSON response.
 * Must be registered after all application routes in app.ts.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ErrorEnvelope>,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: {
          fieldErrors: err.flatten().fieldErrors,
        },
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB size limit'
        : `File upload error: ${err.message}`;
    res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message,
      },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Log unexpected errors with route context while keeping sensitive headers/bodies out of logs.
  const message = err instanceof Error ? err.message : 'Unknown error';
  console.error('[UnhandledError]', {
    method: req.method,
    path: req.originalUrl,
    message,
  });

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
