import { z } from 'zod';

export const CompanySettingsInput = z.object({
  companyName: z.string().trim().min(1).max(80),
});

export type CompanySettingsOutput = {
  companyName: string;
};

export type CompanySettingsInputType = z.infer<typeof CompanySettingsInput>;
export type CompanySettingsOutputType = CompanySettingsOutput;
