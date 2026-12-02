import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { NoteOutputType } from '@shared/dto';

import { notesApi } from '../../api/notes.api';
import { FeatureGate } from '../../components/common/feature-gate';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { useApiMutation, useApiQuery } from '../../hooks/use-api';
import { NoteDialog } from './components/note-dialog';

/**
 * Example CRUD screen for the domain. Copy this folder (`notes.page.tsx` + `components/`), `notes.api.ts`,
 * `notes.dto.ts` and the server feature (`features/notes`) to create a new entity.
 */
export function NotesPage() {
  const { data: notes, loading, refetch } = useApiQuery(notesApi.list, undefined);
  const { mutate: remove } = useApiMutation(notesApi.remove);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<NoteOutputType | null>(null);

  function openNova() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(note: NoteOutputType) {
    setEditing(note);
    setDialogOpen(true);
  }

  async function onRemove(id: string) {
    await remove(id);
    void refetch();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
          <p className="text-sm text-muted-foreground">
            Members see only their own notes; admins and supervisors see everyone&apos;s in the
            workspace.
          </p>
        </div>
        <div className="flex gap-2">
          {/* A feature enabled per tenant: it disappears if the plan does not include `CSV_EXPORT`. */}
          <FeatureGate feature="CSV_EXPORT">
            <Button variant="outline" size="sm" asChild>
              <a href="/api/notes/export">
                <Download className="size-4" />
                Export CSV
              </a>
            </Button>
          </FeatureGate>
          <Button size="sm" onClick={openNova}>
            <Plus className="size-4" />
            Nova note
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : null}

      {notes && notes.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No notes yet. Create the first one.
        </p>
      ) : null}

      <ul className="space-y-2">
        {(notes ?? []).map((note) => (
          <li
            key={note.id}
            className="flex items-start justify-between gap-4 rounded-lg border p-4"
          >
            <div className="min-w-0">
              <p className="font-medium">{note.title}</p>
              {note.content ? (
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {note.content}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Edit note"
                onClick={() => openEdit(note)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove note"
                onClick={() => void onRemove(note.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        note={editing}
        onSaved={() => void refetch()}
      />
    </div>
  );
}
