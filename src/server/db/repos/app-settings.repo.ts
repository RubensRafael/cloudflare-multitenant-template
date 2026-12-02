import { getDb, requireTenantId } from '../../lib/request-context';
import type { RepoOptions } from '../drizzle';
import { appSettings } from '../schema';

export function find({ db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  return db.query.appSettings
    .findFirst({ where: { tenantId }, columns: { companyName: true } })
    .then((r) => r ?? null);
}

export async function upsert(companyName: string, { db = getDb() }: RepoOptions = {}) {
  const tenantId = requireTenantId();
  const [setting] = await db
    .insert(appSettings)
    .values({ tenantId, companyName })
    .onConflictDoUpdate({
      target: [appSettings.tenantId],
      set: { companyName },
    })
    .returning({ companyName: appSettings.companyName });
  return setting;
}
