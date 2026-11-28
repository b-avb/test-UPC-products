export function getApiBaseUrl(): string {
  const rawUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? '';
  if (rawUrl.length === 0) {
    throw new Error(
      'Falta configurar la variable de entorno NEXT_PUBLIC_API_URL.',
    );
  }

  return rawUrl.replace(/\/+$/, '');
}

