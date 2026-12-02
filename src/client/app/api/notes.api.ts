import type { NoteInputType, NoteOutputType } from '../../../shared/dto';
import { callApi } from './call-api';

export const notesApi = {
  list: (_args: void) => callApi<NoteOutputType[]>({ path: '/notes' }),

  create: (body: NoteInputType) =>
    callApi<NoteOutputType>({ method: 'POST', path: '/notes', body }),

  update: ({ id, data }: { id: string; data: NoteInputType }) =>
    callApi<NoteOutputType>({ method: 'PUT', path: `/notes/${id}`, body: data }),

  remove: (id: string) => callApi<void>({ method: 'DELETE', path: `/notes/${id}` }),
};
