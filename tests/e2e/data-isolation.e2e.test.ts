import { beforeEach, describe, expect, it } from 'vitest';

import { notes } from '../../src/server/db/schema';
import type { NoteOutputType } from '../../src/shared/dto/notes.dto';
import { authHeader, getCookie, getCookieForHost } from '../helpers/auth';
import { createNote, createAdminUser } from '../helpers/factories';
import { app, globalDb, newTestTenant, testEnv } from '../helpers/setup';
import { createAuxiliaryTenant } from '../helpers/tenant-b';

const jsonHeaders = { 'Content-Type': 'application/json' };

/**
 * Each test attacks tenant A with an id that only exists in B (or the other way around). The expected result is the same as for a nonexistent id
 * (404, or a list without the foreign data): never 403, which would reveal the resource, and never 200 with foreign data.
 */
describe('data isolation between tenants', () => {
  let tenantB: Awaited<ReturnType<typeof createAuxiliaryTenant>>;
  let adminA: Awaited<ReturnType<typeof createAdminUser>>['user'];
  let adminB: Awaited<ReturnType<typeof createAdminUser>>['user'];
  let cookieA: string;
  let cookieB: string;

  function reqA(path: string, init?: RequestInit) {
    return app.request(path, init, testEnv);
  }

  function reqB(path: string, init?: RequestInit) {
    return app.request(`http://${tenantB.host}${path}`, init, testEnv);
  }

  beforeEach(async () => {
    await newTestTenant();
    tenantB = await createAuxiliaryTenant();

    const a = await createAdminUser({ email: 'admin-a@starter.test' });
    const b = await createAdminUser({ tenantId: tenantB.id, email: 'admin-b@starter.test' });
    adminA = a.user;
    adminB = b.user;
    cookieA = await getCookie(a.user.email, a.password);
    cookieB = await getCookieForHost(tenantB.host, b.user.email, b.password);
  });

  it('GET /notes: A does not see a note from B', async () => {
    const noteA = await createNote({ userId: adminA.id, title: 'Note A' });
    const noteB = await createNote({ userId: adminB.id, tenantId: tenantB.id, title: 'Note B' });

    const response = await reqA('/api/notes', { headers: authHeader(cookieA) });
    const body = (await response.json()) as NoteOutputType[];

    expect(response.status).toBe(200);
    expect(body.map((n) => n.id)).toEqual([noteA.id]);
    expect(body.some((n) => n.id === noteB.id)).toBe(false);
  });

  it('GET /notes/:id from another tenant -> 404', async () => {
    const noteB = await createNote({ userId: adminB.id, tenantId: tenantB.id });

    const response = await reqA(`/api/notes/${noteB.id}`, { headers: authHeader(cookieA) });

    expect(response.status).toBe(404);
  });

  it('PUT /notes/:id from another tenant -> 404 and the note in B does not change', async () => {
    const noteB = await createNote({
      userId: adminB.id,
      tenantId: tenantB.id,
      title: 'Original',
    });

    const response = await reqA(`/api/notes/${noteB.id}`, {
      method: 'PUT',
      headers: { ...jsonHeaders, ...authHeader(cookieA) },
      body: JSON.stringify({ title: 'Hijacked', content: '' }),
    });

    expect(response.status).toBe(404);
    const noBanco = await globalDb.query.notes.findFirst({ where: { id: noteB.id } });
    expect(noBanco?.title).toBe('Original');
  });

  it('DELETE /notes/:id from another tenant -> 404 and the note in B still exists', async () => {
    const noteB = await createNote({ userId: adminB.id, tenantId: tenantB.id });

    const response = await reqA(`/api/notes/${noteB.id}`, {
      method: 'DELETE',
      headers: authHeader(cookieA),
    });

    expect(response.status).toBe(404);
    expect(await globalDb.query.notes.findFirst({ where: { id: noteB.id } })).toBeDefined();
  });

  it("A's cookie is not valid on B's host (401)", async () => {
    const response = await reqB('/api/notes', { headers: authHeader(cookieA) });

    expect(response.status).toBe(401);
  });

  it('the database rejects a note from one tenant pointing to a user from another (composite foreign key)', async () => {
    // Even if a bug in the code forgot the filter, the composite FK (tenantId, userId) prevents the cross reference.
    await expect(
      globalDb.insert(notes).values({
        tenantId: tenantB.id,
        userId: adminA.id,
        title: 'Crossed',
        content: '',
      }),
    ).rejects.toThrow();
  });

  it('each tenant only sees its own notes after creating through the API', async () => {
    await reqA('/api/notes', {
      method: 'POST',
      headers: { ...jsonHeaders, ...authHeader(cookieA) },
      body: JSON.stringify({ title: 'Created in A', content: 'x' }),
    });

    const listB = await reqB('/api/notes', { headers: authHeader(cookieB) });
    expect(((await listB.json()) as NoteOutputType[]).length).toBe(0);

    const listA = await reqA('/api/notes', { headers: authHeader(cookieA) });
    expect(((await listA.json()) as NoteOutputType[]).map((n) => n.title)).toEqual([
      'Created in A',
    ]);
  });
});
