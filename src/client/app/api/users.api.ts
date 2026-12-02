import type {
  CompanySettingsInputType,
  CompanySettingsOutputType,
  UserCreateInputType,
  UserOutputType,
  UserUpdateInputType,
} from '../../../shared/dto';
import { callApi } from './call-api';

export const usersApi = {
  list: (_args: void) => callApi<UserOutputType[]>({ path: '/users' }),

  create: (body: UserCreateInputType) =>
    callApi<UserOutputType>({
      method: 'POST',
      path: '/users',
      body,
    }),

  update: ({ id, data }: { id: string; data: UserUpdateInputType }) =>
    callApi<UserOutputType>({
      method: 'PUT',
      path: `/users/${id}`,
      body: data,
    }),

  updateCompanyName: (body: CompanySettingsInputType) =>
    callApi<CompanySettingsOutputType>({
      method: 'PUT',
      path: '/settings/company',
      body,
    }),
};
