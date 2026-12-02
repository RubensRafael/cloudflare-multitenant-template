# Multi-tenant subdomains on Cloudflare

Production runbook for tenant resolution by subdomain (`tenantMiddleware`, see
`src/server/middlewares/tenant.middleware.ts`). It covers the strategy (wildcard), the
go-live sequence and the post-deploy smoke tests. In the examples, `example.com` is your
domain: replace it with the real one everywhere.

## Strategy: wildcard

Any tenant slug created in the Sys Admin works automatically, with no manual DNS step per
new tenant. The alternative (one record and one route per slug) only makes sense when a
closed set of tenants is allowed; that is not the case here.

## Cloudflare setup (manual, once per domain)

1. **Active zone**: `example.com` must be added as a site in Cloudflare, with the
   nameservers pointing there.
2. **DNS > Records > Add record**, a single wildcard record:

   | Field        | Value                     |
   | ------------ | ------------------------- |
   | Type         | `AAAA`                    |
   | Name         | `*`                       |
   | IPv6 address | `100::`                   |
   | Proxy status | `Proxied` (orange cloud)  |
   | TTL          | Auto                      |

   `100::` is a placeholder address: the Worker never reaches that destination, the
   traffic is intercepted earlier by the Worker Route. A wildcard record only applies
   when there is no exact DNS record for the host: do not add `admin`, `www` etc. as
   records of their own besides this one.

3. **Worker Route**: uncomment and adjust it in `wrangler.jsonc`:

   ```jsonc
   "routes": [{ "pattern": "*.example.com/*", "zone_name": "example.com" }]
   ```

   `wrangler deploy` creates and updates the route by itself.

4. **SSL/TLS > Edge Certificates**: confirm Universal SSL is active. It covers the apex
   and first-level subdomains (`tenant.example.com`, `admin.example.com`); it does not
   cover a second level (`tenant.app.example.com`).

## Worker variables (Settings > Variables and Secrets)

Besides the variables in the `README.md` (Deploy section), production needs:

| Variable                     | Type | Value               |
| ---------------------------- | ---- | ------------------- |
| `BACKEND_TENANT_BASE_DOMAIN` | Text | `example.com`       |
| `BACKEND_SYS_ADMIN_HOST`     | Text | `admin.example.com` |

Without them, `GET /api/health` answers `503` (`config.ok: false`) and
`scripts/deploy.sh` fails the build. Set both **before** the first deploy.

## Go-live sequence

1. set up the zone, the wildcard DNS record and the two variables above (this can be
   done before any deploy);
2. deploy (`npm run deploy`, or the CI pipeline): `scripts/deploy.sh` runs
   `drizzle-kit migrate` and only then `wrangler deploy`, which applies the Worker
   Route;
3. create the first Sys Admin (section below);
4. run the smoke tests;
5. only after validating, apply the final hardening.

The template's `wrangler.jsonc` does **not** turn `workers_dev` off: the Worker also
answers on `<name>.<your-subdomain>.workers.dev` until the wildcard is validated, as a
safety net. That does not open an isolation hole: `tenantMiddleware` rejects that host
with `404`, because it does not match `BACKEND_TENANT_BASE_DOMAIN`.

### Final hardening (after validating)

With the wildcard resolving tenants and the certificate valid, add to `wrangler.jsonc`:

```jsonc
"workers_dev": false,
"preview_urls": false,
```

This blocks any direct request to `workers.dev` at Cloudflare's edge (an extra defense;
the application already blocks that host).

## Post-deploy smoke tests

```bash
curl -i https://known-tenant.example.com/api/health
curl -i https://known-tenant.example.com/api/me
curl -i https://unknown-tenant.example.com/api/me
curl -i https://admin.example.com/api/sys-admin/me
```

And in the browser:

- a valid certificate on a tenant and on `admin.example.com`;
- a session cookie without the `Domain` attribute (host-only): sign in to one tenant and
  confirm the cookie does not show up in requests to another;
- an unknown subdomain answers a controlled error, without falling into any tenant by
  mistake;
- login and password reset point to the tenant's own subdomain.

## Bootstrapping the first Sys Admin in production

`npm run sys-admin:create` reads `BACKEND_DATABASE_URL` from the environment where it is
called. There is deliberately no endpoint or screen for this in production: run it
locally, only once:

```bash
BACKEND_DATABASE_URL="<Neon production pooler connection string>" \
  npm run sys-admin:create -- admin@example.com 'a-strong-password'
```

The connection string comes from the Neon Console (`Connect > Connection pooling`): copy
it only to run the command, and never leave it in a versioned `.env` or in your shell
history. Running it again with the same e-mail changes the password, so the same command
also serves as a reset.

## Local development

`BACKEND_TENANT_BASE_DOMAIN="localhost"` and `BACKEND_SYS_ADMIN_HOST="admin.localhost"` in
the `.env` (see `.env.example`). `http://demo.localhost:5173` and
`http://admin.localhost:5173/sys-admin` work without any real DNS.

## Acceptance criteria

- `a.example.com` and `b.example.com` reach the same Worker and resolve different
  tenants;
- an unknown subdomain answers a controlled error (`404`, no fallback);
- `admin.example.com` opens the Sys Admin; the apex (`example.com`) neither resolves a
  tenant nor serves a landing page;
- the `workers.dev` address cannot be used to bypass tenant resolution (it answers, but
  always with a tenant-not-found `404`);
- Universal SSL is active on first-level hosts;
- `GET /api/health` is called on a reserved, explicit host (`admin.example.com` or the
  diagnostic `workers.dev`), never on a real tenant slug.
