import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';

import type { ApiError } from '../../shared/dto';

interface ZodErrorLike {
  issues: {
    path: PropertyKey[];
    message: string;
    code?: string;
    minimum?: number | bigint;
    maximum?: number | bigint;
    origin?: string;
    format?: string;
  }[];
}

function messageAmigavel(issue: ZodErrorLike['issues'][number]): string {
  if (issue.code === 'custom') {
    return issue.message;
  }

  if (issue.code === 'invalid_type' && issue.message.includes('received undefined')) {
    return 'This field is required.';
  }

  if (issue.code === 'invalid_format' && issue.format === 'email') {
    return 'Enter a valid email.';
  }

  if (issue.code === 'too_small' && issue.origin === 'string' && Number(issue.minimum) > 1) {
    return `Enter at least ${issue.minimum} characters.`;
  }

  if (issue.code === 'too_big' && issue.origin === 'string') {
    return `Enter at most ${issue.maximum} characters.`;
  }

  return 'Enter a valid value.';
}

/**
 * Formats a `ZodError` into the standard `ApiError`. Also serves routes that pick the schema at runtime
 * (`PUT /notes/:id`), which `zValidator` does not support. Structurally typed: the error from
 * `@hono/zod-validator` is not nominally zod's `ZodError`.
 */
export function validationErrorBody(error: ZodErrorLike): ApiError {
  return {
    error: 'validation_error',
    message: 'Review the data you entered.',
    issues: error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: messageAmigavel(issue),
    })),
  };
}

/** `zValidator` with the standard `ApiError` — without the hook, the failure comes out as a raw zod dump. */
export function validate<TSchema extends ZodType, TTarget extends keyof ValidationTargets>(
  target: TTarget,
  schema: TSchema,
) {
  return zValidator(target, schema, (result, c) => {
    if (result.success) {
      return;
    }
    return c.json(validationErrorBody(result.error), 400);
  });
}
