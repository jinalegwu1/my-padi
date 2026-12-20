import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EntryBanner,
  EntryButton,
  EntryHeading,
  EntryProgress,
  EntryScreen,
  EntrySheet,
  useEntryScale,
} from '@/components/entry/entry-layout';
import { fonts, useEntryColors } from '@/constants/theme';
import { COUNTRIES, findCountry } from '@/data/countries';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { selectAccountCountry } from '@/lib/account-country';
import { readSession } from '@/lib/session';
import type { Country } from '@/types';

export default function CountryScreen() {
  const router = useRouter();
  const colors = useEntryColors();
  const { preferences } = usePreferences();
  const { t } = useTranslation();
  const scale = useEntryScale();
  const saving = useRef(false);
  const [selected, setSelected] = useState<Country>(() => findCountry(preferences.countryCode) ?? COUNTRIES[0]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function continueToAccount() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      await selectAccountCountry(selected.code);
      const session = await readSession();
      if (session) {
        router.replace('/chat');
      } else {
        router.replace({ pathname: '/auth', params: { mode: 'register', country: selected.code } });
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Your country preference could not be saved.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <EntryScreen
        onBack={() => router.replace('/onboarding/welcome')}
        backLabel="Back"
        contentStyle={{ paddingBottom: 82 }}>
        <EntryProgress label="STEP 1 OF 2" progress={0.5} />

        <View style={styles.headingWrap}>
          <EntryHeading
            title={'Where are you\nbased?'}
            description={'Choose your country so PADI can set up your\nphone number and local experience.'}
            titleSize={34}
            titleLineHeight={41}
            descriptionSize={14.5}
            descriptionLineHeight={22}
            descriptionGap={16}
          />
        </View>

        <Text
          style={[
            styles.fieldLabel,
            { color: colors.brandText, fontSize: 10 * scale, lineHeight: 14 * scale },
          ]}>
          COUNTRY
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${selected.name}, ${selected.dialCode}`}
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            styles.selector,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              opacity: pressed ? 0.82 : 1,
            },
          ]}>
          <Text style={[styles.flag, { fontSize: 25 * scale, lineHeight: 28 * scale }]}>
            {selected.flag}
          </Text>
          <View style={styles.selectorText}>
            <Text
              style={[
                styles.countryName,
                { color: colors.text, fontSize: 16 * scale, lineHeight: 20 * scale },
              ]}>
              {selected.name}
            </Text>
            <Text
              style={[
                styles.dialCode,
                { color: colors.textSecondary, fontSize: 13 * scale, lineHeight: 18 * scale },
              ]}>
              {selected.dialCode}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.brandText} />
        </Pressable>

        <Text
          style={[
            styles.hint,
            { color: colors.textSecondary, fontSize: 12 * scale, lineHeight: 18 * scale },
          ]}>
          You can change this later in Settings.
        </Text>

        {error ? (
          <View style={styles.bannerWrap}>
            <EntryBanner kind="error" message={error} />
          </View>
        ) : null}

        <View style={styles.spacer} />

        <EntryButton
          title="Continue"
          onPress={() => void continueToAccount()}
          busy={busy}
          style={styles.continueButton}
        />
        <Text
          style={[
            styles.reassurance,
            { color: colors.textSecondary, fontSize: 11.5 * scale, lineHeight: 18 * scale },
          ]}>
          Your country helps PADI format your number correctly.
        </Text>
      </EntryScreen>

      <EntrySheet
        visible={sheetOpen}
        title="Choose your country"
        subtitle="You can change this later in Settings."
        onClose={() => setSheetOpen(false)}
        selectedCode={selected.code}
        onSelect={(country) => {
          setSelected(country);
          setSheetOpen(false);
        }}
        searchPlaceholder={t('onboarding.country.search')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headingWrap: { marginTop: 39 },
  fieldLabel: { fontFamily: fonts.bold, letterSpacing: 1.4, marginTop: 50 },
  selector: {
    marginTop: 12,
    minHeight: 76,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 22,
  },
  flag: { width: 32, textAlign: 'center' },
  selectorText: { flex: 1, marginLeft: 16 },
  countryName: { fontFamily: fonts.bold },
  dialCode: { fontFamily: fonts.regular },
  hint: { fontFamily: fonts.regular, marginTop: 14 },
  bannerWrap: { marginTop: 12 },
  spacer: { flex: 1, minHeight: 12 },
  continueButton: { height: 58, borderRadius: 18 },
  reassurance: {
    fontFamily: fonts.regular,
    textAlign: 'center',
    marginTop: 20,
    minHeight: 20,
  },
});
