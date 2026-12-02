import { HTTPException } from 'hono/http-exception';

import type { NoteInputType, NoteOutputType } from '../../../shared/dto/notes.dto';
import * as notesRepo from '../../db/repos/notes.repo';
import type { Note } from '../../db/schema';
import { assertFeature } from '../../lib/features';
import { requireUser } from '../../lib/request-context';

/**
 * Scope by role: ADMIN and SUPERVISOR see the whole tenant's notes; MEMBER only their own.
 * A resource outside the scope answers 404 (not 403): it does not reveal that it exists.
 */
function userScope(): string | null {
  const { role, id } = requireUser();
  return role === 'MEMBER' ? id : null;
}

function toOutput(note: Note): NoteOutputType {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    userId: note.userId,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

function naoFound(): HTTPException {
  return new HTTPException(404, { message: 'Note not found.' });
}

export async function list(): Promise<NoteOutputType[]> {
  const notes = await notesRepo.findMany(userScope());
  return notes.map(toOutput);
}

export async function get(id: string): Promise<NoteOutputType> {
  const note = await notesRepo.findById(id, userScope());
  if (!note) {
    throw naoFound();
  }
  return toOutput(note);
}

export async function create(input: NoteInputType): Promise<NoteOutputType> {
  const note = await notesRepo.create({ ...input, userId: requireUser().id });
  return toOutput(note);
}

export async function update(id: string, input: NoteInputType): Promise<NoteOutputType> {
  if (!(await notesRepo.findById(id, userScope()))) {
    throw naoFound();
  }
  const note = await notesRepo.update(id, input);
  if (!note) {
    throw naoFound();
  }
  return toOutput(note);
}

export async function remove(id: string): Promise<void> {
  if (!(await notesRepo.findById(id, userScope()))) {
    throw naoFound();
  }
  await notesRepo.remove(id);
}

function cellCsv(value: string): string {
  // Neutralizes formulas (=, +, -, @) that spreadsheets would execute, and escapes quotes.
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Example of a feature enabled per tenant: `assertFeature` returns 403 `feature_not_enabled` if the plan does not include it. */
export async function exportCsv(): Promise<string> {
  assertFeature('CSV_EXPORT');
  const notes = await notesRepo.findMany(userScope());
  const lines = notes.map((note) =>
    [note.id, note.title, note.content, note.createdAt.toISOString()].map(cellCsv).join(','),
  );
  return ['id,title,content,createdAt', ...lines].join('\n');
}
