export type UserRole = 'admin' | 'manager';

export interface SessionUser {
  id: number;
  email: string;
  role: UserRole;
  exp?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
}

export interface RawApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  errorId?: string;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly errorId?: string;

  constructor(status: number, message: string, errorId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errorId = errorId;
  }
}

