import { z } from 'zod';

import type { Bindings } from './types';

export const backendEnvSchema = z.object({
  GLOBAL_BASE_URL: z.url().min(1, 'required'),
  BACKEND_DATABASE_URL: z.string().min(1, 'required'),
  BACKEND_ENVIRONMENT: z.enum(['development', 'production']).default('development'),
  BACKEND_TENANT_BASE_DOMAIN: z.string().min(1, 'required'),
  BACKEND_SYS_ADMIN_HOST: z.string().min(1, 'required'),
  BACKEND_JWT_SECRET: z.string().min(1, 'required'),
  BACKEND_RESEND_API_KEY: z.string().min(1, 'required'),
  BACKEND_RESEND_FROM: z.string().min(1, 'required').default('Starter <onboarding@resend.dev>'),
});

export type BackendEnv = z.infer<typeof backendEnvSchema>;

export class EnvValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(
      [
        'Invalid environment variables:',
        ...issues.map((issue) => `  - ${issue}`),
        '',
        'Check .env.example and fill in your .env.',
      ].join('\n'),
    );
    this.name = 'EnvValidationError';
  }
}

export function parseEnv<TSchema extends z.ZodType>(
  schema: TSchema,
  source: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(source);

  if (result.success) {
    return result.data;
  }

  throw new EnvValidationError(
    result.error.issues.map((issue) => {
      const key = issue.path.join('.') || '(root)';
      return `${key}: ${issue.message}`;
    }),
  );
}

/** `process.env` works in Node (`tsx --env-file`) and in production/`wrangler dev` (Cloudflare populates it). Never validates. */
export const env = process.env as unknown as Bindings;
