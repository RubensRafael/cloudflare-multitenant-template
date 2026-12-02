# Sys Admin

The platform's control area, separate from the tenants.

## Separation

- It has its own address (`BACKEND_SYS_ADMIN_HOST`), login and users. A tenant user
  never gets in here.
- The code uses nothing from the rest of the app, so a change in the app cannot open a
  hole here.
- The first sys admin is created from the terminal:
  `npm run sys-admin:create -- <email> <password>`. The others are created from the
  screen.

## Tenants

- Creating a tenant also creates its first admin, who receives an invite by e-mail.
- **Suspending** takes the tenant offline immediately, but the data stays.

## Features per tenant

- The catalog lives in `src/shared/features.ts`. The example that ships with the
  template is `CSV_EXPORT` (export notes as CSV).
- A new tenant starts with **no** feature enabled.
- The block is enforced by the backend (`assertFeature` / `requireFeature`). The UI
  only hides the button.
- The key is text in the database, not an enum: a new feature does **not** need a
  migration.

---

Where it lives in the code: `src/server/features/sys-admin/`, `src/shared/features.ts`.
