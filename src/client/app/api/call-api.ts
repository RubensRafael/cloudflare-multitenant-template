import type { ApiError as ApiErrorBody } from '../../../shared/dto';

export type ApiRequest<TArgs, TResponse> = (args: TArgs) => Promise<TResponse>;

type CallApiOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, unknown>;
  body?: unknown;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly issues: NonNullable<ApiErrorBody['issues']> = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  issueFor(field: string): string | undefined {
    return this.issues.find((issue) => issue.path === field)?.message;
  }
}

const GENERIC_ERROR_MESSAGE = 'Could not complete the action. Please try again.';

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  const message =
    error instanceof Error && error.message.trim() ? error.message : GENERIC_ERROR_MESSAGE;
  return new ApiError(0, 'network_error', message);
}

export async function callApi<TResponse>({
  method = 'GET',
  path,
  query,
  body,
}: CallApiOptions): Promise<TResponse> {
  const url = new URL(`/api${path}`, window.location.origin);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = payload as ApiErrorBody | null;

    if (response.status === 401) {
      window.dispatchEvent(new Event('app:unauthorized'));
    }

    throw new ApiError(
      response.status,
      error?.error ?? 'unknown_error',
      error?.message ?? `The ${method} ${path} call failed with status ${response.status}.`,
      error?.issues ?? [],
    );
  }

  return payload as TResponse;
}
