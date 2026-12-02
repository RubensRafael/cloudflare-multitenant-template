import type {
  LoginInputType,
  LoginOutputType,
  ResetPasswordInputType,
  RequestResetInputType,
  LoggedInUserOutputType,
} from '../../../shared/dto';
import { callApi } from './call-api';

export const authApi = {
  login: (body: LoginInputType) =>
    callApi<LoginOutputType>({
      method: 'POST',
      path: '/auth/login',
      body,
    }),

  logout: (_args: void) => callApi<void>({ method: 'POST', path: '/auth/logout' }),

  me: (_args: void) => callApi<LoggedInUserOutputType>({ path: '/me' }),

  requestReset: (body: RequestResetInputType) =>
    callApi<void>({
      method: 'POST',
      path: '/auth/request-reset',
      body,
    }),

  resetPassword: (body: ResetPasswordInputType) =>
    callApi<void>({
      method: 'POST',
      path: '/auth/reset-password',
      body,
    }),
};
