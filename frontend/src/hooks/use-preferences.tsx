import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { usePersistentState } from '@/hooks/use-persistent-state';
import type { Preferences } from '@/types';

export const DEFAULT_PREFERENCES: Preferences = {
  onboarded: false,
  countryCode: null,
  languageCode: 'en-NG',
  displayName: '',
  appearance: 'system',
  responsePresentation: 'standard',
  textScale: 1,
  reduceMotion: false,
  highContrast: false,
  notificationsEnabled: true,
  dailyCheckIn: true,
  checkInTime: '08:00',
  age: null,
  gender: null,
  deviceActionsEnabled: false,
  devicePhoneCallsEnabled: true,
  deviceMessagesEnabled: true,
  deviceEmailEnabled: true,
  deviceMusicEnabled: true,
  deviceVideosEnabled: true,
  hapticFeedbackEnabled: true,
  appSoundEffectsEnabled: true,
  dataSaverEnabled: false,
  backgroundActivityEnabled: true,
};

type PreferencesContextValue = {
  preferences: Preferences;
  status: 'loading' | 'ready' | 'error';
  update: (patch: Partial<Preferences>) => void;
  reset: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * App-wide preferences (onboarding answers, appearance, accessibility).
 * Country also syncs to the signed-in account. The remaining values are device preferences.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences, status] = usePersistentState<Preferences>(
    'preferences',
    DEFAULT_PREFERENCES,
  );

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      setPreferences((prev) => ({ ...prev, ...patch }));
    },
    [setPreferences],
  );

  const reset = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, [setPreferences]);

  const value = useMemo(
    () => ({ preferences: { ...DEFAULT_PREFERENCES, ...preferences }, status, update, reset }),
    [preferences, status, update, reset],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>');
  }
  return ctx;
}
