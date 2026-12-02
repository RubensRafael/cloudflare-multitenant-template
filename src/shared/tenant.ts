/** The slug is always exactly one DNS label; host resolution decides whether it belongs to the configured domain before querying the database. */
const TENANT_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export const RESERVED_TENANT_SLUGS = [
  'admin',
  'www',
  'api',
  'app',
  'assets',
  'static',
  'cdn',
  'media',
  'uploads',
  'status',
  'health',
  'auth',
  'login',
  'support',
  'billing',
  'mail',
  'webmail',
  'smtp',
  'imap',
  'pop',
  'autodiscover',
  'autoconfig',
  'localhost',
  'local',
  'dev',
  'development',
  'staging',
  'test',
  'preview',
  'prod',
  'production',
] as const;

const reservedTenantSlugs = new Set<string>(RESERVED_TENANT_SLUGS);
const DNS_NAMESERVER_LABEL = /^ns\d+$/;

export function normalizeTenantSlug(value: string): string {
  return value.trim().toLowerCase();
}

export function isTenantSlugAvailable(value: string): boolean {
  const slug = normalizeTenantSlug(value);
  return (
    TENANT_SLUG_PATTERN.test(slug) &&
    !reservedTenantSlugs.has(slug) &&
    !DNS_NAMESERVER_LABEL.test(slug)
  );
}

type TenantHost = { kind: 'tenant'; slug: string } | { kind: 'sys-admin' } | { kind: 'invalid' };

interface TenantHostOptions {
  baseDomain: string;
  sysAdminHost: string;
}

/** Classifies a hostname already extracted from a URL (does not accept a raw `Host` or a port; no database lookup). */
export function parseTenantHost(hostname: string, options: TenantHostOptions): TenantHost {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const baseDomain = options.baseDomain.toLowerCase().replace(/\.$/, '');
  const sysAdminHost = options.sysAdminHost.toLowerCase().replace(/\.$/, '');

  if (!host || !baseDomain || !sysAdminHost) {
    return { kind: 'invalid' };
  }
  if (host === sysAdminHost) {
    return { kind: 'sys-admin' };
  }

  const suffix = `.${baseDomain}`;
  if (!host.endsWith(suffix)) {
    return { kind: 'invalid' };
  }

  const slug = host.slice(0, -suffix.length);
  if (!isTenantSlugAvailable(slug)) {
    return { kind: 'invalid' };
  }

  return { kind: 'tenant', slug };
}
