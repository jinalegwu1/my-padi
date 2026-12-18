import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { EntryButton, EntryPage } from '@/components/entry/entry-layout';
import { brand, fonts, useType } from '@/constants/theme';
import { useTranslation } from '@/hooks/use-translation';

const features = [
  ['welcome.gist', 'welcome.gist.detail'],
  ['welcome.checkIns', 'welcome.checkIns.detail'],
  ['welcome.history', 'welcome.history.detail'],
] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const type = useType();
  const small = width <= 700;
  const titleSize = (small ? Math.max(42.4, Math.min(69.6, width * 0.095))
    : Math.max(54.4, Math.min(100.8, width * 0.068))) * type.body / 16;
  const arch = {
    borderTopLeftRadius: '48%', borderTopRightRadius: '48%',
    borderBottomLeftRadius: 5, borderBottomRightRadius: 5,
  } as const;

  return (
    <EntryPage>
      <View style={[styles.hero, {
        gap: small ? 16 : Math.min(83, width * 0.06),
        paddingTop: small ? 40 : Math.min(77, width * 0.05),
        paddingBottom: small ? 32 : Math.min(77, width * 0.05),
      }]}>
        <View style={{ flex: small ? 1.15 : 1.1, minWidth: 0, gap: small ? 21 : 32 }}>
          <Text accessibilityRole="header" style={[styles.heading, {
            fontSize: titleSize, lineHeight: titleSize * 0.99, letterSpacing: -titleSize * 0.055,
          }]}>{t('welcome.companion')}</Text>
          <EntryButton welcome title={t('welcome.start')} onPress={() => router.push('/onboarding/country')} />
        </View>
        {width > 355 && (
          <View style={{ flex: small ? 0.85 : 0.9, alignItems: 'center' }}>
            <View style={[styles.frame, arch, { padding: small ? 4 : 8, aspectRatio: small ? 1 / 1.28 : 1 / 0.92 }]}>
              <Image source={require('../../../assets/images/onboarding/ada.jpg')}
                accessible accessibilityLabel="PADI in a patterned headwrap"
                contentFit="cover" contentPosition={{ top: '42%' }} style={[styles.portrait, arch]} />
            </View>
          </View>
        )}
      </View>
      <View style={[styles.features, !small && { flexDirection: 'row', gap: Math.min(48, width * 0.03) }]}>
        {features.map(([title, detail]) => (
          <View key={title} style={[styles.feature, !small && { flex: 1, paddingVertical: 16 }]}>
            <Text accessibilityRole="header" style={[styles.featureTitle, { fontSize: type.title }]}>{t(title)}</Text>
            <Text style={[styles.description, { fontSize: type.body * 0.95, lineHeight: type.body * 1.47 },
              !small && { maxWidth: 266 }]}>{t(detail)}</Text>
          </View>
        ))}
      </View>
    </EntryPage>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center' },
  heading: { fontFamily: fonts.heading, color: brand.cream },
  frame: { width: '100%', maxWidth: 368, borderColor: '#a9905b', borderWidth: 1, backgroundColor: '#2a4638' },
  portrait: { width: '100%', height: '100%', overflow: 'hidden' },
  features: { paddingBottom: 24 },
  feature: { borderTopWidth: 1, borderColor: '#577567', paddingVertical: 14, gap: 6 },
  featureTitle: { fontFamily: fonts.heading, color: brand.gold },
  description: { fontFamily: fonts.regular, color: brand.mist },
});
