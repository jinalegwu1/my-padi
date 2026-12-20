import { useCallback } from 'react';

import { revokeSession } from '@/lib/api';
import { unregisterCurrentPushDevice } from '@/lib/push-notifications';
import { clearSession, type AppSession } from '@/lib/session';

export type SignOutResult = {
  ok: boolean;
  notice: string | null;
  error?: string;
};

/**
 * Signs the device out while best-effort cleaning up push delivery and the
 * server session. Local credentials are always cleared first so a failed
 * network call cannot leave the previous account signed in on this device.
 */
export function useSignOut() {
  return useCallback(async (session: AppSession | null): Promise<SignOutResult> => {
    let revokeFailed = false;
    let pushUnregisterFailed = false;

    if (session) {
      try {
        await unregisterCurrentPushDevice(session.token);
      } catch {
        pushUnregisterFailed = true;
      }
    }

    try {
      await clearSession();
    } catch {
      return {
        ok: false,
        notice: null,
        error: 'The saved session could not be cleared. Restart the app before signing in again.',
      };
    }

    if (session) {
      try {
        await revokeSession(session.token);
      } catch {
        revokeFailed = true;
      }
    }

    if (revokeFailed || pushUnregisterFailed) {
      const notices = [
        pushUnregisterFailed ? 'Push notifications could not be disabled on the server.' : '',
        revokeFailed ? 'The server could not confirm session revocation; the session will expire automatically.' : '',
      ].filter(Boolean);
      return {
        ok: true,
        notice: `You are signed out on this device. ${notices.join(' ')}`,
      };
    }

    return { ok: true, notice: null };
  }, []);
}
