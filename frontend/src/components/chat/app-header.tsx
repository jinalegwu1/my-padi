import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PadiLogo } from '@/components/padi-logo';
import { RadialGlow } from '@/components/chat/radial-glow';
import { fonts, useChatDesign } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';

type RightAction = 'menu' | 'plus' | 'star' | 'none';

type Props = {
  title: string;
  subtitle: string;
  rightAction?: RightAction;
  onRightPress?: () => void;
  rightAccessibilityLabel?: string;
  rightExpanded?: boolean;
};

/**
 * Header shared by Chat, History, Settings and Profile. Standard keeps the
 * warm editorial layout; Premium adds the burgundy gradient, gold halo and
 * ringed emblem from the approved Figma frames.
 */
export function AppHeader({
  title,
  subtitle,
  rightAction = 'none',
  onRightPress,
  rightAccessibilityLabel,
  rightExpanded,
}: Props) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const premium = design.premium;
  const gradient = design.header.gradient ?? [design.background, design.background, design.background];

  const content = (
    <>
      {premium ? (
        <>
          <LinearGradient
            colors={gradient as unknown as readonly [string, string, ...string[]]}
            locations={[0, 0.58, 1]}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <RadialGlow
            color={design.header.goldHalo}
            opacity={0.2}
            size={170}
            style={{ right: -40, top: -46 }}
          />
          <RadialGlow
            color={design.header.glow}
            opacity={0.09}
            size={154}
            style={{ left: -58, top: 38 }}
          />
          <View style={[styles.premiumAccent, { backgroundColor: design.topAccent }]} />
        </>
      ) : null}

      <View style={[styles.row, premium ? styles.premiumRow : styles.standardRow]}>
        {premium ? (
          <View
            style={[
              styles.logoRing,
              { borderColor: design.header.logoRing ?? design.header.subtitle },
            ]}>
            <PadiLogo size={46} accessible />
          </View>
        ) : (
          <PadiLogo size={44} accessible />
        )}
        <View style={styles.textBlock}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: design.header.title,
                fontSize: (premium ? 17 : 19) * scale,
                letterSpacing: premium ? 0.35 : 0,
              },
            ]}>
            {title}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              {
                color: design.header.subtitle,
                fontSize: (premium ? 10.6 : 10.8) * scale,
              },
            ]}>
            {subtitle}
          </Text>
        </View>

        {rightAction === 'menu' || rightAction === 'plus' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rightAccessibilityLabel ?? (rightAction === 'menu' ? 'Open PADI menu' : 'New chat')}
            accessibilityState={rightAction === 'menu' ? { expanded: !!rightExpanded } : undefined}
            onPress={onRightPress}
            hitSlop={6}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: design.header.optionsBackground,
                borderColor: design.header.optionsBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <Ionicons
              name={rightAction === 'menu' ? 'ellipsis-horizontal' : 'add'}
              size={20}
              color={design.header.optionsIcon}
            />
          </Pressable>
        ) : rightAction === 'star' ? (
          <View
            style={styles.star}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <Ionicons
              name="star"
              size={18}
              color={premium ? design.header.subtitle : design.header.goldHalo}
            />
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.hairline,
          premium && styles.premiumHairline,
          { backgroundColor: design.header.hairline },
        ]}
      />
    </>
  );

  return (
    <View
      testID="app-header"
      style={premium ? styles.premiumShell : styles.standardShell}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  standardShell: { position: 'relative', overflow: 'hidden', paddingTop: 4 },
  premiumShell: { position: 'relative', overflow: 'hidden', paddingTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  standardRow: { paddingHorizontal: 18, paddingVertical: 8, gap: 12, minHeight: 64 },
  premiumRow: { paddingHorizontal: 12, paddingVertical: 6, gap: 8, minHeight: 74 },
  logoRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontFamily: fonts.heading },
  subtitle: { fontFamily: fonts.regular },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  star: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  hairline: { position: 'absolute', left: 16, right: 16, bottom: 0, height: 1 },
  premiumHairline: { left: 0, right: 0 },
  premiumAccent: { position: 'absolute', left: 0, right: 0, top: 0, height: 4 },
});
