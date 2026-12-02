import { z } from 'zod';

/** Same casing as the Postgres enum (UPPERCASE), with no conversion layer. */

export const RoleEnum = z.enum(['ADMIN', 'SUPERVISOR', 'MEMBER']);
export type Role = z.infer<typeof RoleEnum>;
