import { z } from 'zod';

export const NoteInput = z.object({
  title: z.string().trim().min(1).max(120),
  content: z.string().max(10_000),
});

export type NoteOutput = {
  id: string;
  title: string;
  content: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
};

export type NoteInputType = z.infer<typeof NoteInput>;
export type NoteOutputType = NoteOutput;
