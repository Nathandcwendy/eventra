/**
 * Domain error hierarchy for predictable HTTP error responses (ADR-005).
 * Services and middleware throw these typed errors; the centralized Express
 * error handler maps them to consistent JSON payloads and status codes.
 */

export interface ErrorDetails {
  [key: string]: unknown;
}

/**
 * Base operational error with HTTP status code and machine-readable error code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetails;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode = 500,
    code = 'INTERNAL_SERVER_ERROR',
    details?: ErrorDetails,
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, new.target);
  }
}

/** 400 Bad Request — schema or business input validation failure. */
export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: ErrorDetails) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

/** 401 Unauthorized — missing, invalid, or expired authentication credentials. */
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

/** 403 Forbidden — authenticated user lacks permission or resource ownership. */
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403, 'FORBIDDEN');
  }
}

/** 404 Not Found — requested entity or route does not exist. */
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

/** 409 Conflict — duplicate record or state/inventory conflict (e.g., sold out). */
export class ConflictError extends AppError {
  constructor(message = 'Resource conflict', details?: ErrorDetails) {
    super(message, 409, 'CONFLICT', details);
  }
}

/** 503 Service Unavailable — optional external dependency (e.g., Cloudinary) not configured. */
export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable') {
    super(message, 503, 'SERVICE_UNAVAILABLE');
  }
}
