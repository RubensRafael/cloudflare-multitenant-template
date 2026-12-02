import { beforeEach, describe, expect, it } from 'vitest';

import type { NoteOutputType } from '../../src/shared/dto/notes.dto';
import { authHeader, getCookie } from '../helpers/auth';
import {
  createNote,
  createAdminUser,
  createMemberUser,
  createSupervisorUser,
  enableFeature,
} from '../helpers/factories';
import { app, newTestTenant, testEnv } from '../helpers/setup';

const jsonHeaders = { 'Content-Type': 'application/json' };

describe('notes (CRUD, role scope and per-tenant feature)', () => {
  let tenantId: string;

  beforeEach(async () => {
    ({ tenantId } = await newTestTenant());
  });

  function req(path: string, cookie: string, init: RequestInit = {}) {
    return app.request(
      path,
      { ...init, headers: { ...jsonHeaders, ...authHeader(cookie), ...(init.headers ?? {}) } },
      testEnv,
    );
  }

  it('without login -> 401', async () => {
    const response = await app.request('/api/notes', {}, testEnv);
    expect(response.status).toBe(401);
  });

  it('a member creates, lists, edits and removes their own note', async () => {
    const { user, password } = await createMemberUser();
    const cookie = await getCookie(user.email, password);

    const created = await req('/api/notes', cookie, {
      method: 'POST',
      body: JSON.stringify({ title: 'First', content: 'text' }),
    });
    expect(created.status).toBe(201);
    const note = (await created.json()) as NoteOutputType;
    expect(note).toMatchObject({ title: 'First', userId: user.id });

    const edited = await req(`/api/notes/${note.id}`, cookie, {
      method: 'PUT',
      body: JSON.stringify({ title: 'Edited', content: '' }),
    });
    expect(edited.status).toBe(200);
    expect(((await edited.json()) as NoteOutputType).title).toBe('Edited');

    const list = await req('/api/notes', cookie);
    expect(((await list.json()) as NoteOutputType[]).map((n) => n.title)).toEqual(['Edited']);

    const removed = await req(`/api/notes/${note.id}`, cookie, { method: 'DELETE' });
    expect(removed.status).toBe(204);
    expect(((await (await req('/api/notes', cookie)).json()) as NoteOutputType[]).length).toBe(0);
  });

  it('validates the body: empty title -> 400', async () => {
    const { user, password } = await createMemberUser();
    const cookie = await getCookie(user.email, password);

    const response = await req('/api/notes', cookie, {
      method: 'POST',
      body: JSON.stringify({ title: '   ', content: '' }),
    });

    expect(response.status).toBe(400);
  });

  it("a member cannot see, edit or remove another member's note (404)", async () => {
    const owner = await createMemberUser({ email: 'owner@starter.test' });
    const intruder = await createMemberUser({ email: 'intruder@starter.test' });
    const note = await createNote({ userId: owner.user.id, title: 'Private' });
    const cookie = await getCookie(intruder.user.email, intruder.password);

    const list = await req('/api/notes', cookie);
    expect(((await list.json()) as NoteOutputType[]).length).toBe(0);
    expect((await req(`/api/notes/${note.id}`, cookie)).status).toBe(404);
    expect(
      (
        await req(`/api/notes/${note.id}`, cookie, {
          method: 'PUT',
          body: JSON.stringify({ title: 'x', content: '' }),
        })
      ).status,
    ).toBe(404);
    expect((await req(`/api/notes/${note.id}`, cookie, { method: 'DELETE' })).status).toBe(404);
  });

  it("admin and supervisor see the whole tenant's notes", async () => {
    const member = await createMemberUser();
    await createNote({ userId: member.user.id, title: 'From the member' });
    const admin = await createAdminUser();
    const supervisor = await createSupervisorUser();

    for (const { user, password } of [admin, supervisor]) {
      const cookie = await getCookie(user.email, password);
      const list = (await (await req('/api/notes', cookie)).json()) as NoteOutputType[];
      expect(list.map((n) => n.title)).toEqual(['From the member']);
    }
  });

  describe('GET /notes/export (feature enabled per tenant)', () => {
    it('without the CSV_EXPORT feature -> 403 feature_not_enabled', async () => {
      const { user, password } = await createAdminUser();
      const cookie = await getCookie(user.email, password);

      const response = await req('/api/notes/export', cookie);

      expect(response.status).toBe(403);
    });

    it('with the feature -> CSV with only the visible notes, and spreadsheet formulas neutralized', async () => {
      const { user, password } = await createAdminUser();
      await createNote({ userId: user.id, title: '=CMD()', content: 'a "b"' });
      await enableFeature(tenantId, 'CSV_EXPORT');
      const cookie = await getCookie(user.email, password);

      const response = await req('/api/notes/export', cookie);

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/csv');
      const csv = await response.text();
      expect(csv.split('\n')[0]).toBe('id,title,content,createdAt');
      expect(csv).toContain(`"'=CMD()"`);
      expect(csv).toContain('"a ""b"""');
    });
  });
});
