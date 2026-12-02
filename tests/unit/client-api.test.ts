import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../src/client/app/api/call-api';
import { notesApi } from '../../src/client/app/api/notes.api';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('window', {
    location: { origin: 'http://localhost:5173' },
    dispatchEvent: vi.fn(),
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('API functions', () => {
  it('sends the body and returns the typed response', async () => {
    const note = { id: 'note-1', title: 'Hello', content: '' };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(note), { status: 201 }));

    await expect(notesApi.create({ title: 'Hello', content: '' })).resolves.toEqual(note);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('http://localhost:5173/api/notes'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'Hello', content: '' }),
      }),
    );
  });

  it('builds the path with the id without exposing HTTP parameters to the screen', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ id: 'note-1', title: 'x', content: '' }), { status: 200 }),
    );

    await notesApi.update({ id: 'note-1', data: { title: 'x', content: '' } });

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('http://localhost:5173/api/notes/note-1');
  });

  it('preserves the validation error and warns when the session expired', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: 'unauthorized', message: 'Session expired.' }), {
        status: 401,
      }),
    );

    await expect(notesApi.list(undefined)).rejects.toMatchObject({
      status: 401,
      code: 'unauthorized',
      message: 'Session expired.',
    } satisfies Partial<ApiError>);
    expect(window.dispatchEvent).toHaveBeenCalledOnce();
  });

  it('identifies method and path when the server sends no error message', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    await expect(notesApi.list(undefined)).rejects.toMatchObject({
      message: 'The GET /notes call failed with status 500.',
    });
  });

  it('does not try to read JSON from an empty response', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(notesApi.remove('note-1')).resolves.toBeNull();
  });
});
