import { HTTPException } from 'hono/http-exception';
import { sign } from 'hono/jwt';

import { env } from '../../env';
import { requireTenantFeatures } from '../../lib/request-context';
import * as usersRepo from '../../db/repos/users.repo';
import { sendEmailResetPassword } from '../../lib/email';
import { PASSWORD_PLACEHOLDER, hashPassword, checkPassword } from '../../lib/password';
import { generateToken, hashToken } from '../../lib/token';
import { getCompanyName } from '../settings/settings.service';
import type { Role } from '../../db/schema';
import type {
  LoginInputType,
  ResetPasswordInputType,
  RequestResetInputType,
  UserCreateInputType,
  LoggedInUserOutputType,
  UserOutputType,
  UserUpdateInputType,
} from '../../../shared/dto/auth.dto';

/** Validity of the session JWT — also the `maxAge` of the cookie that carries it. */
export const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;
const RESET_EXPIRATION_MS = 60 * 60 * 1000;

function createPasswordSetupLink(baseUrl: string, token: string): string {
  const url = new URL('/reset-password', baseUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

/** Internal: the raw token goes into the cookie and never appears in the response body. */
export interface ResultLogin {
  token: string;
  user: LoggedInUserOutputType;
}

interface UserRow {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

function toUserOutput(user: UserRow): UserOutputType {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
  };
}

/** `active` and `role` are NOT trusted from the token: `authMiddleware` re-reads them from the database on every request. */
async function generateJwt(user: UserRow): Promise<string> {
  return sign(
    {
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + SEVEN_DAYS_IN_SECONDS,
    },
    env.BACKEND_JWT_SECRET,
    'HS256',
  );
}

/** Identical message for an unknown e-mail, a wrong password and a deactivated user — it does not reveal which e-mails have an account. */
const CREDENTIALS_INVALID = 'Invalid email or password.';

export async function authenticate(input: LoginInputType): Promise<ResultLogin> {
  const user = await usersRepo.findByEmail(input.email);

  if (!user || !user.active) {
    throw new HTTPException(401, { message: CREDENTIALS_INVALID });
  }

  const passwordValid = await checkPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new HTTPException(401, { message: CREDENTIALS_INVALID });
  }

  const token = await generateJwt(user);
  const companyName = await getCompanyName();
  return {
    token,
    user: {
      ...toUserOutput(user),
      companyName,
      features: [...requireTenantFeatures()],
    },
  };
}

export async function listUsers(): Promise<UserOutputType[]> {
  const users = await usersRepo.findMany();
  return users.map(toUserOutput);
}

export async function currentUser(id: string): Promise<LoggedInUserOutputType> {
  const user = await usersRepo.findById(id);
  if (!user) {
    throw new HTTPException(401, { message: 'Your session is not valid. Please sign in again.' });
  }

  const companyName = await getCompanyName();
  return {
    ...toUserOutput(user),
    companyName,
    features: [...requireTenantFeatures()],
  };
}

export async function createUser(input: UserCreateInputType): Promise<UserOutputType> {
  const existing = await usersRepo.findByEmail(input.email);

  // Invite already completed: repeating it is a no-op (does not change the record or resend the e-mail).
  if (existing && existing.passwordHash !== PASSWORD_PLACEHOLDER) {
    return toUserOutput(existing);
  }

  const token = generateToken();
  const resetTokenHash = await hashToken(token);
  const resetTokenExpiresAt = new Date(Date.now() + RESET_EXPIRATION_MS);
  const dataInvite = {
    name: input.name,
    role: input.role,
    resetTokenHash,
    resetTokenExpiresAt,
  };

  const user = existing
    ? await usersRepo.update(existing.id, dataInvite)
    : await usersRepo.create({
        ...dataInvite,
        email: input.email,
        passwordHash: PASSWORD_PLACEHOLDER,
      });

  if (env.BACKEND_ENVIRONMENT === 'development') {
    console.log(`[auth] invite token for ${input.email}: ${token}`);
  }

  await sendEmailResetPassword(
    env.BACKEND_RESEND_API_KEY,
    env.BACKEND_RESEND_FROM,
    input.email,
    createPasswordSetupLink(env.GLOBAL_BASE_URL, token),
    `set-password-${resetTokenHash}`,
  );

  return toUserOutput(user);
}

export async function updateUser(id: string, input: UserUpdateInputType): Promise<UserOutputType> {
  const existing = await usersRepo.findById(id);
  if (!existing) {
    throw new HTTPException(404, { message: 'User not found.' });
  }

  const updated = await usersRepo.update(id, {
    role: input.role,
    active: input.active,
  });

  return toUserOutput(updated);
}

export async function requestReset(input: RequestResetInputType): Promise<void> {
  const user = await usersRepo.findByEmail(input.email);
  // The caller always responds 204, whether or not the e-mail exists — it does not reveal who has an account.
  if (!user) {
    return;
  }

  const token = generateToken();
  const resetTokenHash = await hashToken(token);
  const resetTokenExpiresAt = new Date(Date.now() + RESET_EXPIRATION_MS);

  await usersRepo.update(user.id, { resetTokenHash, resetTokenExpiresAt });

  // In dev the token goes to the console (no real e-mail).
  if (env.BACKEND_ENVIRONMENT === 'development') {
    console.log(`[auth] password reset token for ${input.email}: ${token}`);
  }

  await sendEmailResetPassword(
    env.BACKEND_RESEND_API_KEY,
    env.BACKEND_RESEND_FROM,
    input.email,
    createPasswordSetupLink(env.GLOBAL_BASE_URL, token),
    `set-password-${resetTokenHash}`,
  );
}

export async function resetPassword(input: ResetPasswordInputType): Promise<void> {
  const resetTokenHash = await hashToken(input.token);
  const user = await usersRepo.findByResetTokenHash(resetTokenHash);

  const tokenValid =
    user?.resetTokenExpiresAt !== null &&
    user?.resetTokenExpiresAt !== undefined &&
    user.resetTokenExpiresAt.getTime() > Date.now();

  if (!user || !tokenValid) {
    throw new HTTPException(400, { message: 'This link is invalid or has expired.' });
  }

  const passwordHash = await hashPassword(input.newPassword);
  await usersRepo.update(user.id, {
    passwordHash,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });
}
