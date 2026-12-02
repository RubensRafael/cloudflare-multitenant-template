# Access and roles

## Tenants

- The tenant comes from the **address that was accessed** (`demo.yourdomain.com`, in
  dev `demo.localhost:5173`) and from nothing else. The suffix is
  `BACKEND_TENANT_BASE_DOMAIN`.
- A **suspended** tenant goes offline immediately; the data stays in the database.
- The sys admin's reserved host (`BACKEND_SYS_ADMIN_HOST`) is never accepted as a
  tenant slug.

## Login and session

- Login with e-mail and password. The session is a 7-day JWT in an `HttpOnly` cookie;
  the token never appears in the response body.
- On every request the server **re-reads from the database** whether the user is still
  active and what their role is. Deactivating a user or changing their role takes
  effect immediately, even with a still-valid token.
- The token is only valid on the host of the tenant that issued it.
- The error message is identical for an unknown e-mail, a wrong password and a
  deactivated user: it does not reveal who has an account.

## Invite and password reset

- The admin creates the user with a name, e-mail and role. The user is created **without
  a password** and receives a link by e-mail (valid for 1 hour) to set one.
- Repeating the invite for an e-mail that already finished sign-up does nothing.
- "Forgot password" uses the same mechanism and **always** answers success, whether or
  not the e-mail exists.
- In development the link shows up in the console, and without a real Resend key the
  e-mail send is skipped.

## Roles

| | Admin | Supervisor | Member |
| --- | --- | --- | --- |
| Users and workspace settings | yes | no | no |
| See the notes of the whole tenant | yes | yes | no, only their own |
| Create, edit and remove their own notes | yes | yes | yes |
| Edit or remove someone else's note | yes | yes | no (404) |

- **User management is admin-only.** The others get 403, not a silent cut.
- **Out of scope is 404.** A member asking for another member's note gets the same
  answer as for a nonexistent id.
- To add roles, change the `role` enum in `src/server/db/schema.ts` and `RoleEnum` in
  `src/shared/dto/enums.ts`, and generate a migration.

---

Where it lives in the code: `src/server/features/auth/`, `src/server/middlewares/`
(`tenant`, `auth`, `require-admin`), `src/server/lib/request-context.ts`.
