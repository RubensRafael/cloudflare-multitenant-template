import { Hono } from 'hono';

import { CompanySettingsInput } from '../../../shared/dto/settings.dto';
import { validate } from '../../lib/validator';
import { requireAdmin } from '../../middlewares/require-admin.middleware';
import type { AppEnv } from '../../types';
import * as settingsService from './settings.service';

export const settingsRoutes = new Hono<AppEnv>().put(
  '/company',
  requireAdmin,
  validate('json', CompanySettingsInput),
  async (c) => {
    const setting = await settingsService.updateCompanyName(c.req.valid('json'));
    return c.json(setting);
  },
);
