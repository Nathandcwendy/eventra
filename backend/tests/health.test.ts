/**
 * Smoke tests verifying the Express foundation, /health endpoint,
 * and centralized 404 error envelope work via Vitest + Supertest.
 */

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('Backend foundation smoke tests', () => {
  const app = createApp();

  it('returns 200 OK on GET /health', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'eventra-backend',
    });
  });

  it('returns a consistent 404 error envelope for unknown routes', async () => {
    const response = await request(app).get('/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /does-not-exist',
      },
    });
  });
});
