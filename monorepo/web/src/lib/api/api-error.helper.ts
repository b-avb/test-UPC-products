import { ApiClientError, RawApiErrorBody } from './api.types';

function formatBackendMessage(rawMessage: string | string[] | undefined): string {
  if (Array.isArray(rawMessage)) {
    return rawMessage.join(' ');
  }

  if (typeof rawMessage === 'string') {
    return rawMessage.trim();
  }

  return '';
}

function resolveStatusFallbackMessage(
  status: number,
  isLoginAttempt: boolean,
  errorId?: string,
): string {
  if (status === 401 && isLoginAttempt) {
    return 'Correo electrónico o contraseña incorrectos.';
  }

  if (status === 401) {
    return 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.';
  }

  if (status === 403) {
    return 'No tienes permisos para realizar esta acción.';
  }

  if (status === 404) {
    return 'El recurso solicitado no existe.';
  }

  if (status >= 500) {
    const idSuffix = errorId ? ` (código de error: ${errorId})` : '';
    return `Ocurrió un error inesperado en el servidor${idSuffix}.`;
  }

  return '';
}

async function safeParseErrorBody(
  response: Response,
): Promise<RawApiErrorBody> {
  try {
    const data: unknown = await response.json();
    if (typeof data === 'object' && data !== null) {
      return data as RawApiErrorBody;
    }
    return {};
  } catch {
    return {};
  }
}

export async function buildApiClientError(
  response: Response,
  isLoginAttempt: boolean,
): Promise<ApiClientError> {
  const payload = await safeParseErrorBody(response);
  const errorId =
    typeof payload.errorId === 'string' ? payload.errorId : undefined;

  const statusOverride = resolveStatusFallbackMessage(
    response.status,
    isLoginAttempt,
    errorId,
  );

  if (
    response.status === 401 ||
    response.status === 403 ||
    response.status >= 500
  ) {
    return new ApiClientError(response.status, statusOverride, errorId);
  }

  const backendMessage = formatBackendMessage(payload.message);
  const finalMessage =
    backendMessage || statusOverride || 'No se pudo completar la solicitud.';

  return new ApiClientError(response.status, finalMessage, errorId);
}

