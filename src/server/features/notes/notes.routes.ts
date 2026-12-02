import { Hono } from 'hono';

import { NoteInput } from '../../../shared/dto/notes.dto';
import { validate } from '../../lib/validator';
import type { AppEnv } from '../../types';
import * as notesService from './notes.service';

export const notesRoutes = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await notesService.list()))

  // Before `/:id`, otherwise "export" would be read as an id.
  .get('/export', async (c) => {
    const csv = await notesService.exportCsv();
    return c.body(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="notes.csv"',
    });
  })

  .get('/:id', async (c) => c.json(await notesService.get(c.req.param('id'))))

  .post('/', validate('json', NoteInput), async (c) =>
    c.json(await notesService.create(c.req.valid('json')), 201),
  )

  .put('/:id', validate('json', NoteInput), async (c) =>
    c.json(await notesService.update(c.req.param('id'), c.req.valid('json'))),
  )

  .delete('/:id', async (c) => {
    await notesService.remove(c.req.param('id'));
    return c.body(null, 204);
  });
