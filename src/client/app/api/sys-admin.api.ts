import type {
  FeatureCatalogItemOutputType,
  FeatureToggleInputType,
  SysAdminCreateInputType,
  SysAdminLoginInputType,
  SysAdminLoginOutputType,
  SysAdminOutputType,
  TenantCreateInputType,
  TenantOutputType,
  TenantUpdateInputType,
} from '../../../shared/dto';
import { callApi } from './call-api';

export const sysAdminApi = {
  login: (body: SysAdminLoginInputType) =>
    callApi<SysAdminLoginOutputType>({
      method: 'POST',
      path: '/sys-admin/login',
      body,
    }),

  logout: (_args: void) =>
    callApi<void>({
      method: 'POST',
      path: '/sys-admin/logout',
    }),

  me: (_args: void) =>
    callApi<SysAdminOutputType>({
      path: '/sys-admin/me',
    }),

  listUsers: (_args: void) =>
    callApi<SysAdminOutputType[]>({
      path: '/sys-admin/users',
    }),

  createUser: (body: SysAdminCreateInputType) =>
    callApi<SysAdminOutputType>({
      method: 'POST',
      path: '/sys-admin/users',
      body,
    }),

  listTenants: (_args: void) =>
    callApi<TenantOutputType[]>({
      path: '/sys-admin/tenants',
    }),

  createTenant: (body: TenantCreateInputType) =>
    callApi<TenantOutputType>({
      method: 'POST',
      path: '/sys-admin/tenants',
      body,
    }),

  updateTenant: ({ id, data }: { id: string; data: TenantUpdateInputType }) =>
    callApi<TenantOutputType>({
      method: 'PUT',
      path: `/sys-admin/tenants/${id}`,
      body: data,
    }),

  listFeatures: (_args: void) =>
    callApi<FeatureCatalogItemOutputType[]>({
      path: '/sys-admin/features',
    }),

  toggleFeature: ({
    tenantId,
    key,
    data,
  }: {
    tenantId: string;
    key: string;
    data: FeatureToggleInputType;
  }) =>
    callApi<TenantOutputType>({
      method: 'PUT',
      path: `/sys-admin/tenants/${tenantId}/features/${encodeURIComponent(key)}`,
      body: data,
    }),
};
