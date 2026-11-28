import {
  AUTH_TOKEN_CHANGE_EVENT,
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_UNAUTHORIZED_EVENT,
  SSR_TOKEN_SENTINEL,
} from './auth.constants';

export type TokenStoreSnapshot = string | null | typeof SSR_TOKEN_SENTINEL;

function isBrowserEnvironment(): boolean {
  return typeof window !== 'undefined';
}

export function getStoredToken(): string | null {
  if (!isBrowserEnvironment()) {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (!raw || raw.trim().length === 0) {
    return null;
  }

  return raw.trim();
}

export function setStoredToken(token: string): void {
  if (!isBrowserEnvironment()) {
    return;
  }

  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  window.dispatchEvent(new Event(AUTH_TOKEN_CHANGE_EVENT));
}

export function clearStoredToken(): void {
  if (!isBrowserEnvironment()) {
    return;
  }

  window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_TOKEN_CHANGE_EVENT));
}

export function notifyUnauthorizedSession(): void {
  clearStoredToken();
  if (!isBrowserEnvironment()) {
    return;
  }

  window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
}

export function subscribeToTokenStore(onStoreChange: () => void): () => void {
  if (!isBrowserEnvironment()) {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent): void => {
    if (event.key === null || event.key === AUTH_TOKEN_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener(AUTH_TOKEN_CHANGE_EVENT, onStoreChange);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(AUTH_TOKEN_CHANGE_EVENT, onStoreChange);
    window.removeEventListener('storage', handleStorage);
  };
}

export function getTokenClientSnapshot(): TokenStoreSnapshot {
  return getStoredToken();
}

export function getTokenServerSnapshot(): TokenStoreSnapshot {
  return SSR_TOKEN_SENTINEL;
}

