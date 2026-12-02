import { describe, expect, it } from 'vitest';

import { TenantCreateInput, TenantUpdateInput } from '../../src/shared/dto/tenants.dto';

describe('DTOs of tenants', () => {
  it('normalizes the slug before handing it to the service', () => {
    const input = TenantCreateInput.parse({
      name: 'Acme Workspace',
      slug: ' Acme-A ',
      administrator: { name: 'Ana', email: 'ana@example.com' },
    });

    expect(input.slug).toBe('acme-a');
  });

  it('rejects a reserved slug and an empty update', () => {
    expect(() =>
      TenantCreateInput.parse({
        name: 'Admin',
        slug: 'admin',
        administrator: { name: 'Ana', email: 'ana@example.com' },
      }),
    ).toThrow('Invalid or reserved slug.');
    expect(() => TenantUpdateInput.parse({})).toThrow('Provide at least one field to update.');
  });
});
