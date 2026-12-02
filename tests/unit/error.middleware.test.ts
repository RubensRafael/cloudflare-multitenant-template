import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { validationErrorBody } from '../../src/server/lib/validator';
import { onError } from '../../src/server/middlewares/error.middleware';
import type { AppEnv } from '../../src/server/types';

function appWithError(error: Error) {
  const app = new Hono<AppEnv>();
  app.onError(onError);
  app.get('/failure', () => {
    throw error;
  });
  return app;
}

describe('error middleware', () => {
  const ambienteOriginal = process.env.BACKEND_ENVIRONMENT;

  afterEach(() => {
    vi.restoreAllMocks();
    process.env.BACKEND_ENVIRONMENT = ambienteOriginal;
  });

  it('hides the message of unexpected errors in production', async () => {
    process.env.BACKEND_ENVIRONMENT = 'production';
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('internal detail');

    const response = await appWithError(error).request('/failure');

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: 'internal_server_error',
      message: 'Internal server error.',
    });
    expect(log).toHaveBeenCalledWith(
      '[api] unhandled error:',
      { method: 'GET', path: '/failure', tenantId: null },
      error,
    );
  });

  it('shows the message of unexpected errors in development', async () => {
    process.env.BACKEND_ENVIRONMENT = 'development';
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await appWithError(new Error('internal detail')).request('/failure');

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: 'internal_server_error',
      message: 'internal detail',
    });
  });

  it('preserves custom backend messages in production', async () => {
    process.env.BACKEND_ENVIRONMENT = 'production';
    const response = await appWithError(
      new HTTPException(409, { message: 'Known conflict.' }),
    ).request('/failure');

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: 'http_error',
      message: 'Known conflict.',
    });
  });

  it('does not expose technical validation messages', () => {
    expect(
      validationErrorBody({
        issues: [
          {
            code: 'invalid_type',
            path: ['title'],
            message: 'Invalid input: expected string, received undefined',
          },
          {
            code: 'invalid_format',
            format: 'uuid',
            path: ['categoryId'],
            message: 'Invalid UUID',
          },
        ],
      }),
    ).toEqual({
      error: 'validation_error',
      message: 'Review the data you entered.',
      issues: [
        { path: 'title', message: 'This field is required.' },
        { path: 'categoryId', message: 'Enter a valid value.' },
      ],
    });
  });

  it('preserves the messages of custom validation rules', () => {
    expect(
      validationErrorBody({
        issues: [
          {
            code: 'custom',
            path: ['items'],
            message: 'Each item can appear only once.',
          },
        ],
      }).issues,
    ).toEqual([{ path: 'items', message: 'Each item can appear only once.' }]);
  });
});
