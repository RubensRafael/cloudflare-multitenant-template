import type { PgInsertValue, PgTable } from 'drizzle-orm/pg-core';

import type { Db } from './drizzle';

export async function insertMany<TTable extends PgTable>(
  db: Db,
  table: TTable,
  values: PgInsertValue<TTable>[],
): Promise<void> {
  if (values.length === 0) {
    return;
  }
  await db.insert(table).values(values);
}
