import { notes, tenantFeatures, users } from '../../src/server/db/schema';
import { hashPassword } from '../../src/server/lib/password';
import { globalDb, currentTestTenantId } from './setup';

interface CreateUserOptions {
  name?: string;
  email?: string;
  password?: string;
  active?: boolean;
  tenantId?: string;
}

async function createUserWithRole(
  role: 'ADMIN' | 'SUPERVISOR' | 'MEMBER',
  defaults: { name: string; email: string },
  options: CreateUserOptions,
) {
  const tenantId = options.tenantId ?? currentTestTenantId();
  const password = options.password ?? 'super-secret-password';
  const [user] = await globalDb
    .insert(users)
    .values({
      tenantId,
      name: options.name ?? defaults.name,
      email: options.email ?? defaults.email,
      role,
      active: options.active ?? true,
      passwordHash: await hashPassword(password),
    })
    .returning();
  return { user, password };
}

export function createAdminUser(options: CreateUserOptions = {}) {
  return createUserWithRole(
    'ADMIN',
    { name: 'Admin of Test', email: 'admin@starter.test' },
    options,
  );
}

export function createSupervisorUser(options: CreateUserOptions = {}) {
  return createUserWithRole(
    'SUPERVISOR',
    { name: 'Supervisor of Test', email: 'supervisor@starter.test' },
    options,
  );
}

export function createMemberUser(options: CreateUserOptions = {}) {
  return createUserWithRole(
    'MEMBER',
    { name: 'Member of Test', email: 'member@starter.test' },
    options,
  );
}

interface CreateNoteOptions {
  userId: string;
  title?: string;
  content?: string;
  tenantId?: string;
}

export async function createNote(options: CreateNoteOptions) {
  const tenantId = options.tenantId ?? currentTestTenantId();
  const [note] = await globalDb
    .insert(notes)
    .values({
      tenantId,
      userId: options.userId,
      title: options.title ?? 'Note of test',
      content: options.content ?? '',
    })
    .returning();
  return note;
}

export async function enableFeature(tenantId: string, featureKey: string) {
  const [feature] = await globalDb
    .insert(tenantFeatures)
    .values({ tenantId, featureKey, enabled: true })
    .returning();
  return feature;
}
