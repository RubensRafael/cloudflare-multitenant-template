import { describe, expect, it } from 'vitest';

import {
  RESERVED_TENANT_SLUGS,
  isTenantSlugAvailable,
  normalizeTenantSlug,
  parseTenantHost,
} from '../../src/shared/tenant';

describe('namespace of tenants', () => {
  it('normalizes the slug and rejects invalid DNS labels', () => {
    expect(normalizeTenantSlug(' Acme-A ')).toBe('acme-a');
    expect(isTenantSlugAvailable('Acme-A')).toBe(true);
    expect(isTenantSlugAvailable('-acme')).toBe(false);
    expect(isTenantSlugAvailable('acme-')).toBe(false);
    expect(isTenantSlugAvailable('acme.a')).toBe(false);
  });

  it('rejects the whole centralized list of reserved names and nameservers', () => {
    for (const slug of RESERVED_TENANT_SLUGS) {
      expect(isTenantSlugAvailable(slug)).toBe(false);
    }

    expect(isTenantSlugAvailable('ns1')).toBe(false);
    expect(isTenantSlugAvailable('ns123')).toBe(false);
  });

  it('accepts only one label immediately before the base domain', () => {
    const options = { baseDomain: 'example.com', sysAdminHost: 'admin.example.com' };

    expect(parseTenantHost('ACME-A.example.com.', options)).toEqual({
      kind: 'tenant',
      slug: 'acme-a',
    });
    expect(parseTenantHost('admin.example.com', options)).toEqual({ kind: 'sys-admin' });
    expect(parseTenantHost('example.com', options)).toEqual({ kind: 'invalid' });
    expect(parseTenantHost('a.b.example.com', options)).toEqual({ kind: 'invalid' });
    expect(parseTenantHost('unknown.workers.dev', options)).toEqual({ kind: 'invalid' });
  });

  it('works with slug.localhost in development', () => {
    expect(
      parseTenantHost('acme.localhost', {
        baseDomain: 'localhost',
        sysAdminHost: 'admin.localhost',
      }),
    ).toEqual({ kind: 'tenant', slug: 'acme' });
  });
});
