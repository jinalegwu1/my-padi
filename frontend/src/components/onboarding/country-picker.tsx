import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { fonts, radius, spacing, useColors, useEntryColors, useType } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { searchCountries } from '@/data/countries';
import type { Country } from '@/types';

type Props = {
  onboarding?: boolean;
  selectedCode: string | null;
  onSelect: (country: Country) => void;
  searchPlaceholder: string;
};

/** Searchable country list. Used by onboarding and by Settings. */
export function CountryPicker({ selectedCode, onSelect, searchPlaceholder, onboarding = false }: Props) {
  const theme = useColors();
  const entry = useEntryColors();
  const { preferences } = usePreferences();
  const colors = onboarding
    ? {
        card: entry.surface,
        text: entry.text,
        border: entry.border,
        primary: entry.focus,
        primarySoft: entry.surfaceMuted,
        muted: entry.muted,
        inputBackground: entry.inputBackground,
        inputBorder: entry.inputBorder,
      }
    : { ...theme, inputBackground: theme.card, inputBorder: theme.border };
  const { t } = useTranslation();
  const type = useType();
  const bodySize = onboarding ? 14 * preferences.textScale : type.body;
  const smallSize = onboarding ? 12 * preferences.textScale : type.caption;
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const matches = searchCountries(query);
    return onboarding ? [...matches].sort((a, b) => a.name.localeCompare(b.name)) : matches;
  }, [query, onboarding]);

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.search,
          { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
        ]}>
        <Ionicons name="search" size={17} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={searchPlaceholder}
          autoCorrect={false}
          style={[styles.searchInput, { color: colors.text, fontSize: bodySize }]}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('country.clear')}
            onPress={() => setQuery('')}
            hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        style={styles.listView}
        data={results}
        keyExtractor={(item) => item.code}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, onboarding && { gap: 0 }]}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.muted, fontSize: smallSize }]}>
            {t('country.noMatches')}
          </Text>
        }
        renderItem={({ item }) => {
          const selected = item.code === selectedCode;
          return (
            <Pressable
              accessibilityRole={onboarding ? 'button' : 'radio'}
              accessibilityState={{ selected }}
              accessibilityLabel={onboarding ? item.name : `${item.name}, ${item.dialCode}`}
              onPress={() => onSelect(item)}
              style={({ pressed }) => [
                styles.row,
                onboarding && styles.countryRow,
                {
                  backgroundColor: selected ? colors.primarySoft : colors.card,
                  borderColor: selected ? colors.primary : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Text style={styles.flag}>{item.flag}</Text>
              <View style={styles.rowText}>
                <Text style={[styles.name, { color: colors.text, fontSize: bodySize }]}>
                  {item.name}
                </Text>
                <Text style={[styles.dial, { color: colors.muted, fontSize: smallSize }]}>
                  {item.dialCode}
                </Text>
              </View>
              {selected ? (
                <Ionicons name="checkmark-circle" size={21} color={colors.primary} />
              ) : onboarding ? <Ionicons name="chevron-forward" size={17} color={colors.muted} /> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 0, gap: spacing.md },
  listView: { flex: 1 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, paddingVertical: spacing.sm },
  list: { gap: spacing.sm, paddingBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  countryRow: { minHeight: 48, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 0, borderWidth: 0, borderTopWidth: 1 },
  flag: { fontSize: 24 },
  rowText: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.medium },
  dial: { fontFamily: fonts.regular },
  empty: { fontFamily: fonts.regular, textAlign: 'center', paddingVertical: spacing.xl },
});
