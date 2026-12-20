import { useRouter } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { EntryButton, EntryScreen, useEntryScale } from '@/components/entry/entry-layout';
import { RadialGlow } from '@/components/chat/radial-glow';
import { PadiLogo } from '@/components/padi-logo';
import { fonts, useEntryColors } from '@/constants/theme';

function WelcomeHeader() {
  const colors = useEntryColors();
  const scale = useEntryScale();
  return (
    <View style={styles.header}>
      <Text
        style={[
          styles.culturalIdentity,
          { color: colors.brandText, fontSize: 10 * scale, lineHeight: 14 * scale },
        ]}>
        IDOMA  •  NIGERIA
      </Text>
      <Text
        accessible={false}
        style={[
          styles.menuMark,
          { color: colors.accent, fontSize: 18 * scale, lineHeight: 20 * scale },
        ]}>
        ✦
      </Text>
    </View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const colors = useEntryColors();
  const { width } = useWindowDimensions();
  const compact = width < 360;
  const scale = useEntryScale() * (compact ? 0.88 : 1);
  const frameWidth = width >= 700 ? 390 : width;
  const emblemSize = compact ? 176 : 224;
  const haloSize = 240;
  const haloLeft = (frameWidth - 56 - haloSize) / 2;

  return (
    <EntryScreen header={<WelcomeHeader />} contentStyle={styles.content}>
      <View style={[styles.emblemWrap, { height: emblemSize }]}>
        <RadialGlow
          color={colors.halo}
          opacity={colors.haloOpacity}
          size={haloSize}
          style={{ left: haloLeft, top: -8 }}
        />
        <PadiLogo size={emblemSize} accessible />
      </View>

      <View style={styles.copy}>
        <Text style={[styles.eyebrow, { color: colors.brandText, fontSize: 10 * scale }]}>
          YOUR PERSONAL DIGITAL BEST FRIEND
        </Text>
        <Text
          accessibilityRole="header"
          style={[
            styles.headline,
            {
              color: colors.text,
              fontSize: 34 * scale,
              lineHeight: 41 * scale,
            },
          ]}>
          A good friend,{'\n'}right in your corner.
        </Text>
        <Text
          style={[
            styles.description,
            {
              color: colors.textSecondary,
              fontSize: 15 * scale,
              lineHeight: 22 * scale,
            },
          ]}>
          Chat, learn, laugh and figure things out —{'\n'}with PADI by your side.
        </Text>
      </View>

      <View style={styles.spacer} />

      <View style={styles.actions}>
        <EntryButton
          title="Get started"
          onPress={() => router.push('/onboarding/country')}
          style={styles.primaryButton}
        />
        <EntryButton
          title="I already have an account"
          variant="secondary"
          onPress={() => router.push({ pathname: '/auth', params: { mode: 'login' } })}
          style={styles.secondaryButton}
        />
      </View>
    </EntryScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 33,
    height: 77,
  },
  culturalIdentity: { fontFamily: fonts.bold, letterSpacing: 1.2 },
  menuMark: { fontFamily: fonts.bold, width: 20, textAlign: 'center' },
  content: { paddingTop: 0 },
  emblemWrap: { alignItems: 'center', justifyContent: 'center' },
  copy: { alignItems: 'center', marginTop: 12 },
  eyebrow: { fontFamily: fonts.bold, letterSpacing: 1.4, textAlign: 'center' },
  headline: { fontFamily: fonts.bold, textAlign: 'center', marginTop: 13 },
  description: { fontFamily: fonts.regular, textAlign: 'center', marginTop: 24 },
  spacer: { flex: 1, minHeight: 14 },
  actions: { gap: 14, marginBottom: 56 },
  primaryButton: { height: 58, borderRadius: 18 },
  secondaryButton: { height: 54, borderRadius: 18 },
});
