import { z } from 'zod';

export const SysAdminLoginInput = z.object({
  email: z.email(),
  password: z.string().min(1),
});

// The password comes directly (sys admins have no e-mail reset).
export const SysAdminCreateInput = z.object({
  email: z.email(),
  password: z.string().min(8, 'At least 8 characters'),
});

export type SysAdminOutput = {
  id: string;
  email: string;
  createdAt: string;
};

export type SysAdminLoginOutput = {
  sysAdmin: SysAdminOutput;
};

export type SysAdminLoginInputType = z.infer<typeof SysAdminLoginInput>;
export type SysAdminCreateInputType = z.infer<typeof SysAdminCreateInput>;
export type SysAdminOutputType = SysAdminOutput;
export type SysAdminLoginOutputType = SysAdminLoginOutput;
