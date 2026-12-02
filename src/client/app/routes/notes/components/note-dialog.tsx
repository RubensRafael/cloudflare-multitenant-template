import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { NoteInput, type NoteInputType, type NoteOutputType } from '@shared/dto';

import { notesApi } from '../../../api/notes.api';
import { Button } from '../../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../components/ui/form';
import { Input } from '../../../components/ui/input';
import { useApiMutation } from '../../../hooks/use-api';

const EMPTY: NoteInputType = { title: '', content: '' };

export function NoteDialog({
  open,
  onOpenChange,
  note,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `null` = creating; with a value = editing. */
  note: NoteOutputType | null;
  onSaved: () => void;
}) {
  const { mutate: create, loading: creating } = useApiMutation(notesApi.create);
  const { mutate: update, loading: updating } = useApiMutation(notesApi.update);

  const form = useForm<NoteInputType>({
    resolver: zodResolver(NoteInput),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) {
      form.reset(note ? { title: note.title, content: note.content } : EMPTY);
    }
  }, [open, note, form]);

  async function onSubmit(data: NoteInputType) {
    if (note) {
      await update({ id: note.id, data });
    } else {
      await create(data);
    }
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{note ? 'Edit note' : 'New note'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      rows={5}
                      className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={creating || updating}>
                {creating || updating ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
