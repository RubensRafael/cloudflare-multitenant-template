import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';

import type { ApiError } from '../../shared/dto';
import { env } from '../env';
import { validationErrorBody } from '../lib/validator';
import type { AppEnv } from '../types';

export const onError: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof ZodError) {
    return c.json(validationErrorBody(error), 400);
  }

  if (error instanceof HTTPException) {
    // `cause` is an optional stable code (see `lib/features.ts`); without it, `http_error`.
    const cause = error.cause;
    const code =
      cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string'
        ? cause.code
        : 'http_error';
    const body: ApiError = {
      error: code,
      message: error.message,
    };
    return c.json(body, error.status);
  }

  console.error(
    '[api] unhandled error:',
    { method: c.req.method, path: new URL(c.req.url).pathname, tenantId: c.var.tenant?.id ?? null },
    error,
  );

  const body: ApiError = {
    error: 'internal_server_error',
    message:
      env.BACKEND_ENVIRONMENT === 'production'
        ? 'Internal server error.'
        : error instanceof Error
          ? error.message
          : 'Unexpected internal error.',
  };

  return c.json(body, 500);
};
