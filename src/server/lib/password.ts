import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/** Does not start with `$2`, so `checkPassword` always fails: a new user can only sign in after the first reset. */
export const PASSWORD_PLACEHOLDER = 'no-password-set:awaiting-first-reset';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/** `false` also for a hash that is not bcrypt (the placeholder); the `catch` covers a 60-char hash with an invalid salt. */
export async function checkPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}
