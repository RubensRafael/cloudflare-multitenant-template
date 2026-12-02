import { z } from 'zod';

import { isTenantSlugAvailable, normalizeTenantSlug } from '../tenant';
import type { FeatureKeyEnumType } from './features.dto';

export const StatusTenant = z.enum(['ACTIVE', 'SUSPENDED']);

/** The slug arrives with any capitalization/whitespace and crosses the API already normalized; the host middleware uses the same rule. */
export const TenantSlugInput = z
  .string()
  .transform(normalizeTenantSlug)
  .refine(isTenantSlugAvailable, 'Invalid or reserved slug.');

export type TenantOutput = {
  id: string;
  slug: string;
  name: string;
  status: StatusTenantType;
  createdAt: string;
  updatedAt: string;
  /** Only the Sys Admin can change it. */
  features: FeatureKeyEnumType[];
};

export const TenantCreateInput = z.object({
  name: z.string().trim().min(1),
  slug: TenantSlugInput,
  administrator: z.object({
    name: z.string().trim().min(1),
    email: z.email(),
  }),
});

export const TenantUpdateInput = z
  .object({
    name: z.string().trim().min(1).optional(),
    status: StatusTenant.optional(),
  })
  .refine((input) => input.name !== undefined || input.status !== undefined, {
    message: 'Provide at least one field to update.',
  });

export type StatusTenantType = z.infer<typeof StatusTenant>;
export type TenantOutputType = TenantOutput;
export type TenantCreateInputType = z.infer<typeof TenantCreateInput>;
export type TenantUpdateInputType = z.infer<typeof TenantUpdateInput>;
