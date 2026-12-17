/**
 * Reusable Zod request validation middleware (ADR-005).
 * Validates params, query, and body against Zod schemas and stores parsed outputs
 * on res.locals.validated to stay compatible with Express 5's read-only req.query getter.
 */

import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';

export interface RequestSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidatedRequestData<TBody = unknown, TQuery = unknown, TParams = unknown> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

/**
 * Validates incoming request segments and forwards ZodErrors to the central error handler.
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated: ValidatedRequestData = {
        body: schemas.body ? schemas.body.parse(req.body) : req.body,
        query: schemas.query ? schemas.query.parse(req.query) : req.query,
        params: schemas.params ? schemas.params.parse(req.params) : req.params,
      };
      res.locals.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Strongly typed accessor for validated request segments inside controllers.
 */
export function getValidated<TBody = unknown, TQuery = unknown, TParams = unknown>(
  res: Response,
): ValidatedRequestData<TBody, TQuery, TParams> {
  return res.locals.validated as ValidatedRequestData<TBody, TQuery, TParams>;
}
