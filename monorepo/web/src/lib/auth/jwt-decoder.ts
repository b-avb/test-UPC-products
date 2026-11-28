import { SessionUser, UserRole } from '../api/api.types';

function decodeBase64UrlUtf8(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const remainder = normalized.length % 4;
    const padded =
      remainder === 0 ? normalized : normalized + '='.repeat(4 - remainder);

    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isValidRole(value: unknown): value is UserRole {
  return value === UserRole.Admin || value === UserRole.Manager;
}

function isTokenExpired(exp: number | undefined): boolean {
  if (exp === undefined) {
    return false;
  }

  return exp * 1000 <= Date.now();
}

export function decodeSessionUserFromToken(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const decodedJson = decodeBase64UrlUtf8(parts[1]);
  if (!decodedJson) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(decodedJson);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const candidate = parsed as Record<string, unknown>;
    const id = candidate.id;
    const email = candidate.email;
    const role = candidate.role;
    const exp =
      typeof candidate.exp === 'number' ? candidate.exp : undefined;

    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      typeof email !== 'string' ||
      email.trim().length === 0 ||
      !isValidRole(role)
    ) {
      return null;
    }

    if (isTokenExpired(exp)) {
      return null;
    }

    return {
      id,
      email,
      role,
      exp,
    };
  } catch {
    return null;
  }
}
