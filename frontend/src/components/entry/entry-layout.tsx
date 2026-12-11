import type { ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PadiAvatar } from '@/components/padi-avatar';
import { brand, fonts, useType } from '@/constants/theme';
import { useTranslation } from '@/hooks/use-translation';

type PageProps = {
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  scroll?: boolean;
};

export function EntryPage({ children, onBack, backLabel, scroll = true }: PageProps) {
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const type = useType();
  const small = width <= 700;
  const shell = [styles.shell, {
    paddingHorizontal: small ? 22 : Math.min(84, width * 0.06),
    paddingVertical: small ? 18 : Math.min(58, width * 0.04),
  }];
  const content = (
    <>
      <View style={[styles.header, { paddingBottom: small ? 13 : 21 }]}>
        <View style={styles.brand}>
          <PadiAvatar size={38} style={{ height: 36 }} />
          <Text style={styles.wordmark}>PADI</Text>
        </View>
        {onBack && (
          <Pressable accessibilityRole="button" accessibilityLabel={backLabel ?? t('onboarding.back')}
            onPress={onBack} style={styles.back}>
            <Text style={[styles.backText, { fontSize: type.body }]}>← {t('onboarding.back')}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </>
  );
  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={shell}>{content}</ScrollView>
        ) : (
          <View style={[shell, styles.flex]}>{content}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function EntryDetails({ title, description, children, onBack, backLabel, countryList = false }: {
  title: string;
  description?: string;
  children: ReactNode;
  onBack: () => void;
  backLabel?: string;
  countryList?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const small = width <= 700;
  const type = useType();
  const titleSize = (small ? 45 : Math.min(80, width * 0.056)) * type.body / 16;
  return (
    <EntryPage onBack={onBack} backLabel={backLabel} scroll={!countryList}>
      <View style={[styles.detail, {
        flexDirection: small ? 'column' : 'row',
        alignItems: small ? 'stretch' : 'flex-start',
        gap: small ? 22 : Math.min(83, width * 0.06),
        paddingVertical: small ? 27 : Math.min(75, width * 0.05),
      }, countryList && styles.flex]}>
        <View style={!small && styles.introColumn}>
          <Text accessibilityRole="header" style={[styles.heading, {
            fontSize: titleSize, lineHeight: titleSize, letterSpacing: -titleSize * 0.055,
            maxWidth: small ? undefined : titleSize * 5,
          }]}>{title}</Text>
          {description && <Text style={[styles.description, { fontSize: type.body }]}>{description}</Text>}
        </View>
        <View style={[!small && styles.sheetColumn, countryList && { flexShrink: 1, minHeight: 0 }]}>
          <View style={[styles.sheet, { padding: small ? 20 : Math.min(width * 0.03, 32) },
            countryList && { height: Math.min(height * 0.55, 528) + (small ? 100 : 124), flexShrink: 1 }]}>
            {children}
          </View>
        </View>
      </View>
    </EntryPage>
  );
}

export function EntryButton({ title, onPress, busy = false, welcome = false }: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  welcome?: boolean;
}) {
  const type = useType();
  const small = useWindowDimensions().width <= 700;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={onPress}
      style={({ pressed }) => [styles.button, welcome && styles.goldButton,
        welcome && { gap: small ? 14 : 29, minHeight: small ? 48 : 52 }, (pressed || busy) && styles.pressed]}>
      {busy ? <ActivityIndicator color={brand.cream} /> : (
        <>
          <Text style={[styles.buttonText, { fontSize: type.body, color: welcome ? brand.forest : brand.cream }]}>{title}</Text>
          {welcome && <Text accessible={false} style={styles.arrow}>→</Text>}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: brand.forest },
  flex: { flex: 1, minHeight: 0 },
  shell: { width: '100%', maxWidth: 1200, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: brand.rule },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  wordmark: { fontFamily: fonts.serif, fontWeight: 'bold', fontSize: 26.4, letterSpacing: 1.85, color: brand.gold },
  back: { borderRadius: 50, borderWidth: 1, borderColor: '#70867a', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  backText: { fontFamily: fonts.regular, color: brand.cream },
  detail: { minWidth: 0 },
  introColumn: { flex: 1, minWidth: 0 },
  heading: { fontFamily: fonts.serif, color: brand.cream },
  description: { color: brand.mist, fontFamily: fonts.regular, lineHeight: 25, marginTop: 16, maxWidth: 330 },
  sheet: { minWidth: 0, borderRadius: 22, backgroundColor: brand.cream },
  sheetColumn: { flex: 1.15 },
  button: { minHeight: 52, borderRadius: 32, backgroundColor: brand.forest, alignItems: 'center',
    justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 22, paddingVertical: 12 },
  goldButton: { backgroundColor: brand.gold, alignSelf: 'flex-start' },
  buttonText: { fontFamily: fonts.bold },
  arrow: { color: brand.forest, fontSize: 22, lineHeight: 26, fontFamily: fonts.bold },
  pressed: { opacity: 0.75 },
});
