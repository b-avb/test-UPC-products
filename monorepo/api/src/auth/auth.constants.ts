export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

export const JWT_ALGORITHM = 'HS256' as const;
export const JWT_EXPIRES_IN = '8h' as const;
export const JWT_EXPIRES_IN_SECONDS = 8 * 60 * 60;

export const BEARER_PREFIX_REGEX = /^Bearer\s+(\S+)$/i;

export const READ_ONLY_HTTP_METHODS = new Set<string>([
  'GET',
  'HEAD',
  'OPTIONS',
]);

