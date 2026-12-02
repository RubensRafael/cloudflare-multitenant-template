import * as appSettingsRepo from '../../db/repos/app-settings.repo';
import type {
  CompanySettingsInputType,
  CompanySettingsOutputType,
} from '../../../shared/dto/settings.dto';

export const DEFAULT_COMPANY_NAME = 'Starter';

export async function getCompanyName(): Promise<string> {
  const setting = await appSettingsRepo.find();
  return setting?.companyName ?? DEFAULT_COMPANY_NAME;
}

export async function updateCompanyName(
  input: CompanySettingsInputType,
): Promise<CompanySettingsOutputType> {
  return appSettingsRepo.upsert(input.companyName);
}
