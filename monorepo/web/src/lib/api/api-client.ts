import {
  getStoredToken,
  notifyUnauthorizedSession,
} from '../auth/token-storage';
import { HTTP_STATUS, getApiBaseUrl } from './api.constants';
import { buildApiClientError } from './api-error.helper';
import { ApiClientError, ApiRequestOptions } from './api.types';

function normalizeEndpointPath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

function buildRequestHeaders(
  hasJsonBody: boolean,
  skipAuth: boolean,
): HeadersInit {
  const headers: Record<string, string> = {};

  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }

  if (skipAuth) {
    return headers;
  }

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function executeRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const method = options.method ?? 'GET';
  const skipAuth = options.skipAuth ?? false;
  const hasJsonBody = options.body !== undefined;
  const url = `${getApiBaseUrl()}${normalizeEndpointPath(path)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: buildRequestHeaders(hasJsonBody, skipAuth),
      body: hasJsonBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiClientError(
      HTTP_STATUS.NETWORK_ERROR,
      'No fue posible conectar con el servidor. Verifica que la API esté en ejecución.',
    );
  }

  if (response.status === HTTP_STATUS.UNAUTHORIZED && !skipAuth) {
    notifyUnauthorizedSession();
    throw await buildApiClientError(response, false);
  }

  if (!response.ok) {
    throw await buildApiClientError(response, skipAuth);
  }

  if (response.status === HTTP_STATUS.NO_CONTENT) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

export const apiClient = {
  get<TResponse>(
    path: string,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<TResponse> {
    return executeRequest<TResponse>(path, { ...options, method: 'GET' });
  },

  post<TResponse>(
    path: string,
    body: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<TResponse> {
    return executeRequest<TResponse>(path, {
      ...options,
      method: 'POST',
      body,
    });
  },

  put<TResponse>(
    path: string,
    body: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<TResponse> {
    return executeRequest<TResponse>(path, {
      ...options,
      method: 'PUT',
      body,
    });
  },

  delete<TResponse = void>(
    path: string,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<TResponse> {
    return executeRequest<TResponse>(path, { ...options, method: 'DELETE' });
  },
};
