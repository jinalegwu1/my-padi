import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import type { ResponsePresentation } from '@/types';

const SESSION_KEY = 'padi.auth.session.v1';
const listeners = new Set<() => void>();

/** Account-scoped state must discard cached data when credentials change. */
export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function notifySession(): void {
  listeners.forEach((listener) => listener());
}

export type AppSession = {
  token: string;
  expires_at: string;
  user: { id: string; full_name: string; entitlement?: ResponsePresentation };
};

function isSession(value: unknown): value is AppSession {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<AppSession>;
  return (
    typeof session.token === 'string' &&
    typeof session.expires_at === 'string' &&
    Date.parse(session.expires_at) > Date.now() &&
    !!session.user &&
    typeof session.user.id === 'string' &&
    typeof session.user.full_name === 'string' &&
    (session.user.entitlement === undefined ||
      session.user.entitlement === 'standard' ||
      session.user.entitlement === 'premium')
  );
}

export async function readSession(): Promise<AppSession | null> {
  const serialized =
    Platform.OS === 'web'
      ? typeof sessionStorage === 'undefined'
        ? null
        : sessionStorage.getItem(SESSION_KEY)
      : await SecureStore.getItemAsync(SESSION_KEY);
  if (!serialized) return null;

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    await clearSession();
    return null;
  }
  if (!isSession(value)) {
    await clearSession();
    return null;
  }
  return value;
}

export async function saveSession(session: AppSession): Promise<void> {
  const serialized = JSON.stringify(session);
  if (Platform.OS === 'web') {
    if (typeof sessionStorage === 'undefined') {
      throw new Error('Browser session storage is unavailable.');
    }
    sessionStorage.setItem(SESSION_KEY, serialized);
    notifySession();
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, serialized);
  notifySession();
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SESSION_KEY);
    notifySession();
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
  notifySession();
}
