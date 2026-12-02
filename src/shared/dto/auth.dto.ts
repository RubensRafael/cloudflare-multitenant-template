import { z } from 'zod';

import { RoleEnum } from './enums';
import type { Role } from './enums';
import type { FeatureKeyEnumType } from './features.dto';

export const LoginInput = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type UserOutput = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};

/** Session user, with the visual settings and the tenant's effective features (`AuthProvider.hasFeature`). */
export type LoggedInUserOutput = UserOutput & {
  companyName: string;
  features: FeatureKeyEnumType[];
};

/** The token travels in an `HttpOnly` cookie, never in the body. */
export type LoginOutput = {
  user: LoggedInUserOutput;
};

/** Invite: the user is created without a password and receives a link by e-mail to set one. */
export const UserCreateInput = z.object({
  name: z.string().min(1),
  email: z.email(),
  role: RoleEnum,
});

// No password (created with a placeholder). `role` and `email` are only set when the invite is created.
export const UserUpdateInput = z
  .object({
    role: RoleEnum.optional(),
    active: z.boolean().optional(),
  })
  .partial();

export const RequestResetInput = z.object({
  email: z.email(),
});

export const ResetPasswordInput = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export type LoginInputType = z.infer<typeof LoginInput>;
export type UserOutputType = UserOutput;
export type LoggedInUserOutputType = LoggedInUserOutput;
export type LoginOutputType = LoginOutput;
export type UserCreateInputType = z.infer<typeof UserCreateInput>;
export type UserUpdateInputType = z.infer<typeof UserUpdateInput>;
export type RequestResetInputType = z.infer<typeof RequestResetInput>;
export type ResetPasswordInputType = z.infer<typeof ResetPasswordInput>;
