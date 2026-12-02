import { HTTPException } from 'hono/http-exception';
import { sign } from 'hono/jwt';

import * as sysAdminRepo from '../../db/repos/sys-admin.repo';
import { env } from '../../env';
import { hashPassword, checkPassword } from '../../lib/password';
import type {
  SysAdminCreateInputType,
  SysAdminLoginInputType,
  SysAdminOutputType,
} from '../../../shared/dto';

/** Validity of the sys admin session JWT — also the cookie's `maxAge`. */
export const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;

interface SysAdminRow {
  id: string;
  email: string;
  createdAt: Date;
}

function toSysAdminOutput(sysAdmin: SysAdminRow): SysAdminOutputType {
  return {
    id: sysAdmin.id,
    email: sysAdmin.email,
    createdAt: sysAdmin.createdAt.toISOString(),
  };
}

export async function authenticateSysAdmin(
  input: SysAdminLoginInputType,
): Promise<{ token: string; sysAdmin: SysAdminOutputType }> {
  const sysAdmin = await sysAdminRepo.findByEmail(input.email);

  if (!sysAdmin || !(await checkPassword(input.password, sysAdmin.passwordHash))) {
    throw new HTTPException(401, { message: 'Invalid email or password.' });
  }

  const token = await sign(
    {
      sub: sysAdmin.id,
      type: 'sysadmin',
      exp: Math.floor(Date.now() / 1000) + SEVEN_DAYS_IN_SECONDS,
    },
    env.BACKEND_JWT_SECRET,
    'HS256',
  );

  return { token, sysAdmin: toSysAdminOutput(sysAdmin) };
}

export async function sysAdminCurrent(id: string): Promise<SysAdminOutputType> {
  const sysAdmin = await sysAdminRepo.findById(id);
  if (!sysAdmin) {
    throw new HTTPException(404, { message: 'Sys admin not found.' });
  }
  return toSysAdminOutput(sysAdmin);
}

export async function listSysAdmins(): Promise<SysAdminOutputType[]> {
  const sysAdmins = await sysAdminRepo.findMany();
  return sysAdmins.map(toSysAdminOutput);
}

export async function createSysAdmin(input: SysAdminCreateInputType): Promise<SysAdminOutputType> {
  const existing = await sysAdminRepo.findByEmail(input.email);
  if (existing) {
    throw new HTTPException(409, { message: 'This email is already in use.' });
  }

  const passwordHash = await hashPassword(input.password);
  const sysAdmin = await sysAdminRepo.create({ email: input.email, passwordHash });
  return toSysAdminOutput(sysAdmin);
}
