import 'dotenv/config';

import { randomUUID } from 'node:crypto';

import { Client } from 'pg';

import { hashPassword } from '../src/server/lib/password';

/**
 * For local dev only — never run against production. Creates a demo tenant with one user per role and
 * a few notes. Uses `pg` directly, without going through Drizzle. Idempotent: if the tenant already exists, it does nothing.
 */
const TENANT_SLUG = 'demo';
const PASSWORD_DEFAULT = 'password123';
const USUARIOS = [
  { name: 'Admin (dev)', email: 'admin@starter.local', role: 'ADMIN' },
  { name: 'Supervisor (dev)', email: 'supervisor@starter.local', role: 'SUPERVISOR' },
  { name: 'Member (dev)', email: 'member@starter.local', role: 'MEMBER' },
] as const;

async function main() {
  const databaseUrl = process.env.BACKEND_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('BACKEND_DATABASE_URL is not set -- check your .env.');
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const existing = await client.query('SELECT 1 FROM "tenants" WHERE "slug" = $1', [TENANT_SLUG]);
    if (existing.rowCount) {
      console.log(`Dev tenant already exists (${TENANT_SLUG}) -- nothing to do.`);
      return;
    }

    // Slug of `.env.example` (`BACKEND_TENANT_BASE_DOMAIN=localhost` -> http://demo.localhost:5173).
    const tenantId = randomUUID();
    await client.query(
      `INSERT INTO "tenants" ("id", "slug", "name", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, now(), now())`,
      [tenantId, TENANT_SLUG, 'Workspace Demo'],
    );
    await client.query(
      `INSERT INTO "app_settings" ("id", "tenantId", "companyName", "updatedAt")
       VALUES ($1, $2, $3, now())`,
      [randomUUID(), tenantId, 'Starter Demo'],
    );
    // Only the demo tenant gets CSV_EXPORT; a new tenant starts with no grants.
    await client.query(
      `INSERT INTO "tenant_features" ("tenantId", "featureKey", "enabled", "updatedAt")
       VALUES ($1, 'CSV_EXPORT', true, now())`,
      [tenantId],
    );
    console.log(`Dev tenant created: ${TENANT_SLUG} (http://${TENANT_SLUG}.localhost:5173).`);

    const passwordHash = await hashPassword(PASSWORD_DEFAULT);
    const idPorEmail = new Map<string, string>();
    for (const user of USUARIOS) {
      const id = randomUUID();
      idPorEmail.set(user.email, id);
      await client.query(
        `INSERT INTO "users" ("id", "tenantId", "name", "email", "passwordHash", "role", "active", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6::"Role", true, now(), now())`,
        [id, tenantId, user.name, user.email, passwordHash, user.role],
      );
      console.log(`Dev ${user.role} user created: ${user.email} / ${PASSWORD_DEFAULT}`);
    }

    const notes = [
      {
        owner: 'admin@starter.local',
        title: 'Welcome',
        content: 'This note belongs to the admin.',
      },
      {
        owner: 'member@starter.local',
        title: 'My first note',
        content: 'Only I and the admins can see it.',
      },
      { owner: 'member@starter.local', title: 'Another note', content: '' },
    ];
    for (const note of notes) {
      await client.query(
        `INSERT INTO "notes" ("id", "tenantId", "userId", "title", "content", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, now(), now())`,
        [randomUUID(), tenantId, idPorEmail.get(note.owner), note.title, note.content],
      );
    }
    console.log(`${notes.length} example notes created.`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
