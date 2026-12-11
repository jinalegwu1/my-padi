import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Text } from 'react-native';

import { EntryDetails } from '@/components/entry/entry-layout';
import { CountryPicker } from '@/components/onboarding/country-picker';
import { palette } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { selectAccountCountry } from '@/lib/account-country';
import { readSession } from '@/lib/session';
import type { Country } from '@/types';

export default function CountryScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  const selecting = useRef(false);
  const [error, setError] = useState('');

  async function chooseCountry(country: Country) {
    if (selecting.current) return;
    selecting.current = true;
    setError('');
    try {
      await selectAccountCountry(country.code);
      const session = await readSession();
      router.replace(session ? '/chat' : { pathname: '/auth', params: { country: country.code } });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Your country preference could not be saved.');
    } finally {
      selecting.current = false;
    }
  }

  return (
    <EntryDetails title={t('country.choose')} countryList onBack={() => router.replace('/onboarding/welcome')}>
      <CountryPicker onboarding selectedCode={preferences.countryCode} onSelect={chooseCountry}
        searchPlaceholder={t('onboarding.country.search')} />
      {error ? <Text accessibilityRole="alert" style={{ color: palette.light.danger }}>{error}</Text> : null}
    </EntryDetails>
  );
}
