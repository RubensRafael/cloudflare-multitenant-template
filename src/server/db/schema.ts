import {
  boolean,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const role = pgEnum('Role', ['ADMIN', 'SUPERVISOR', 'MEMBER']);
export type Role = (typeof role.enumValues)[number];
export const statusTenant = pgEnum('StatusTenant', ['ACTIVE', 'SUSPENDED']);

const dataHour = () => timestamp({ precision: 3, mode: 'date' });
const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () => dataHour().defaultNow().notNull();
const updatedAt = () =>
  dataHour()
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date());

export const tenants = pgTable(
  'tenants',
  {
    id: id(),
    slug: text().notNull(),
    name: text().notNull(),
    status: statusTenant().default('ACTIVE').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex().on(t.slug)],
);
export type Tenant = typeof tenants.$inferSelect;

export const users = pgTable(
  'users',
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    role: role().notNull(),
    active: boolean().default(true).notNull(),
    resetTokenHash: text(),
    resetTokenExpiresAt: dataHour(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    tenantId: uuid()
      .notNull()
      .references(() => tenants.id),
  },
  (t) => [
    uniqueIndex().on(t.tenantId, t.email),
    // Target of the composite foreign keys of the domain tables: guarantees the reference stays in the same tenant.
    uniqueIndex().on(t.tenantId, t.id),
    index().on(t.tenantId, t.resetTokenHash),
  ],
);

/**
 * Example domain entity. The pattern to copy:
 * - `tenantId` on every domain table;
 * - COMPOSITE foreign key `(tenantId, userId) -> users(tenantId, id)`, so the database rejects a reference
 *   across tenants even if a bug in the code forgets the filter.
 */
export const notes = pgTable(
  'notes',
  {
    id: id(),
    title: text().notNull(),
    content: text().notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    tenantId: uuid()
      .notNull()
      .references(() => tenants.id),
    userId: uuid().notNull(),
  },
  (t) => [
    uniqueIndex().on(t.tenantId, t.id),
    index().on(t.tenantId, t.userId),
    foreignKey({
      columns: [t.tenantId, t.userId],
      foreignColumns: [users.tenantId, users.id],
    }),
  ],
);
export type Note = typeof notes.$inferSelect;

/** Platform administrators (control plane): outside any tenant, they can only access the sys-admin host. */
export const sysAdmins = pgTable(
  'sys_admins',
  {
    id: id(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.email)],
);

export const appSettings = pgTable(
  'app_settings',
  {
    id: id(),
    companyName: text().notNull(),
    updatedAt: updatedAt(),
    tenantId: uuid()
      .notNull()
      .references(() => tenants.id),
  },
  (t) => [uniqueIndex().on(t.tenantId)],
);

/** No row = feature disabled (fail closed); disabling writes `enabled: false` instead of deleting. */
export const tenantFeatures = pgTable(
  'tenant_features',
  {
    tenantId: uuid()
      .notNull()
      .references(() => tenants.id),
    featureKey: text().notNull(),
    enabled: boolean().default(true).notNull(),
    updatedAt: updatedAt(),
    updatedBySysAdminId: uuid(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.featureKey] })],
);
