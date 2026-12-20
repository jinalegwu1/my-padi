import { fetchAccountEntitlement } from '@/lib/api';
import { readSession, saveSession, type AppSession } from '@/lib/session';
import { readJSON, writeJSON } from '@/lib/storage';
import type { ResponsePresentation } from '@/types';

/** Unknown or legacy values fall back to the Standard experience. */
export function normalizeEntitlement(value: unknown): ResponsePresentation {
  return value === 'premium' ? 'premium' : 'standard';
}

export function sessionEntitlement(session: AppSession | null): ResponsePresentation | null {
  if (!session?.user.entitlement) return null;
  return normalizeEntitlement(session.user.entitlement);
}

/** Refreshes the account's plan and keeps the stored session in step. */
export async function syncAccountEntitlement(session: AppSession): Promise<ResponsePresentation> {
  const entitlement = normalizeEntitlement(await fetchAccountEntitlement(session.token));
  const current = await readSession();
  if (current?.token === session.token && current.user.entitlement !== entitlement) {
    await saveSession({ ...current, user: { ...current.user, entitlement } });
  }
  return entitlement;
}

/** Applies the account plan to the device's response presentation. */
export async function applyEntitlementPreference(entitlement: ResponsePresentation): Promise<void> {
  const preferences = await readJSON<Record<string, unknown>>('preferences', {});
  if (preferences.responsePresentation !== entitlement) {
    await writeJSON('preferences', { ...preferences, responsePresentation: entitlement });
  }
}
