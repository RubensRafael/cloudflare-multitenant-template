# Documentation

The template covers what every multi-tenant SaaS needs and ships with one example
entity (`notes`) to show the pattern. Read in this order:

| Doc | Topic |
| --- | --- |
| [01-access-and-roles.md](01-access-and-roles.md) | Tenants, login and what each role can do |
| [06-sys-admin.md](06-sys-admin.md) | Creating tenants and enabling features |
| [07-cloudflare-subdomains.md](07-cloudflare-subdomains.md) | Operations: DNS and deploy |
| [08-code-patterns.md](08-code-patterns.md) | Technical patterns for the back end, the front end and the tests |

(The numbering skips 02 to 05 on purpose: they were the domain documents of the
project this template was extracted from, and were removed.)

## Ideas that show up everywhere

- **Every tenant is isolated.** The subdomain defines the tenant, and a tenant never
  sees another tenant's data. Two layers guarantee it: the `tenantId` filter in every
  repo and the composite `(tenantId, id)` foreign keys in the database.
- **Out of scope is 404, never 403.** A member only sees what is theirs; what is not
  simply does not show up.
- **The backend decides.** The UI only hides buttons; roles and features are checked
  on the server.
- **A new feature starts turned off.** Each tenant only gets what the sys admin
  enables.
