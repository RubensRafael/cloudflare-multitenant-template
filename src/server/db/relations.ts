import { defineRelations, type RelationsFilter } from 'drizzle-orm';

import * as schema from './schema';

export const relations = defineRelations(schema, (r) => ({
  users: {
    notes: r.many.notes({
      from: [r.users.tenantId, r.users.id],
      to: [r.notes.tenantId, r.notes.userId],
    }),
  },
  notes: {
    user: r.one.users({
      from: [r.notes.tenantId, r.notes.userId],
      to: [r.users.tenantId, r.users.id],
      optional: false,
    }),
  },
}));

type Relations = typeof relations;

/** Relational filter (RQB v2) of `db.query.<table>`, for a `where` built outside the repo. */
export type WhereOf<T extends keyof Relations> = RelationsFilter<Relations[T], Relations>;
