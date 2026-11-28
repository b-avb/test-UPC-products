import { HTTP_STATUS } from './api.constants';
import { ApiClientError, RawApiErrorBody } from './api.types';

function extractMessageList(
  rawMessage: string | string[] | undefined,
): string[] {
  if (Array.isArray(rawMessage)) {
    return rawMessage
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
    return [rawMessage.trim()];
  }

  return [];
}

function resolveStatusFallbackMessage(
  status: number,
  isLoginAttempt: boolean,
  errorId?: string,
): string {
  if (status === HTTP_STATUS.UNAUTHORIZED && isLoginAttempt) {
    return 'Correo electrónico o contraseña incorrectos.';
  }

  if (status === HTTP_STATUS.UNAUTHORIZED) {
    return 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.';
  }

  if (status === HTTP_STATUS.FORBIDDEN) {
    return 'No tienes permisos para realizar esta acción.';
  }

  if (status === HTTP_STATUS.NOT_FOUND) {
    return 'El recurso solicitado no existe.';
  }

  if (status === HTTP_STATUS.CONFLICT) {
    return 'El código UPC indicado ya existe.';
  }

  if (status >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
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
  const backendMessages = extractMessageList(payload.message);
  const statusFallback = resolveStatusFallbackMessage(
    response.status,
    isLoginAttempt,
    errorId,
  );

  const shouldUseFixedSpanishMessage =
    response.status === HTTP_STATUS.UNAUTHORIZED ||
    response.status === HTTP_STATUS.FORBIDDEN ||
    response.status === HTTP_STATUS.CONFLICT ||
    response.status >= HTTP_STATUS.INTERNAL_SERVER_ERROR;

  if (shouldUseFixedSpanishMessage) {
    return new ApiClientError(
      response.status,
      statusFallback,
      backendMessages.length > 0 ? backendMessages : [statusFallback],
      errorId,
    );
  }

  const primaryMessage =
    backendMessages.join(' ') ||
    statusFallback ||
    'No se pudo completar la solicitud.';

  return new ApiClientError(
    response.status,
    primaryMessage,
    backendMessages.length > 0 ? backendMessages : [primaryMessage],
    errorId,
  );
}
