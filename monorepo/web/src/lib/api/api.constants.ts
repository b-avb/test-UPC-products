export const HTTP_STATUS = {
  NETWORK_ERROR: 0,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export function getApiBaseUrl(): string {
  const rawUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? '';
  if (rawUrl.length === 0) {
    throw new Error(
      'Falta configurar la variable de entorno NEXT_PUBLIC_API_URL.',
    );
  }

  return rawUrl.replace(/\/+$/, '');
}
