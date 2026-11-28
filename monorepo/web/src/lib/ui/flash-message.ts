import { useSyncExternalStore } from 'react';

let currentFlashMessage: string | null = null;
const listeners = new Set<() => void>();

function notifyFlashListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function setFlashMessage(message: string): void {
  currentFlashMessage = message;
  notifyFlashListeners();
}

export function clearFlashMessage(): void {
  if (currentFlashMessage === null) {
    return;
  }
  currentFlashMessage = null;
  notifyFlashListeners();
}

function subscribeToFlashMessage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getFlashSnapshot(): string | null {
  return currentFlashMessage;
}

function getFlashServerSnapshot(): string | null {
  return null;
}

export function useFlashMessage(): string | null {
  return useSyncExternalStore(
    subscribeToFlashMessage,
    getFlashSnapshot,
    getFlashServerSnapshot,
  );
}

