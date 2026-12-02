import 'dotenv/config';

import { createDb } from '../src/server/db/drizzle';
import { sysAdmins } from '../src/server/db/schema';
import { hashPassword } from '../src/server/lib/password';

/**
 * Uso: npm run sys-admin:create -- <email> <password>
 * The only way to create the first sys admin (there is no public sign-up). If the e-mail already exists, it updates the password.
 */
async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Usage: npm run sys-admin:create -- <email> <password>');
    process.exitCode = 1;
    return;
  }

  const databaseUrl = process.env.BACKEND_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('BACKEND_DATABASE_URL is not set -- check your .env.');
  }

  const { db, close } = createDb(databaseUrl);
  try {
    const passwordHash = await hashPassword(password);
    await db
      .insert(sysAdmins)
      .values({ email, passwordHash })
      .onConflictDoUpdate({ target: sysAdmins.email, set: { passwordHash } });
    console.log(`Sys admin created/updated: ${email}`);
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
