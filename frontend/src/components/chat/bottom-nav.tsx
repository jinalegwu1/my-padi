import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useChatDesign } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { key: string; label: string; route: string; icon: IconName; activeIcon: IconName }[] = [
  { key: 'chat', label: 'Chat', route: '/(tabs)/chat', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses' },
  { key: 'history', label: 'History', route: '/(tabs)/history', icon: 'time-outline', activeIcon: 'time' },
  { key: 'settings', label: 'Settings', route: '/(tabs)/settings', icon: 'settings-outline', activeIcon: 'settings' },
  { key: 'profile', label: 'Profile', route: '/(tabs)/profile', icon: 'person-outline', activeIcon: 'person' },
];

/** Approved four-tab PADI navigation with the burgundy/gold premium treatment. */
export function BottomNav() {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = preferences.textScale ?? 1;
  const current = pathname.split('/').filter(Boolean).pop() ?? 'chat';
  const bottomInset = Math.max(insets.bottom, 0);

  return (
    <View
      testID="bottom-nav"
      style={[
        styles.wrap,
        {
          backgroundColor: design.nav.surface,
          paddingBottom: bottomInset,
        },
      ]}>
      <View style={[styles.topBorder, { backgroundColor: design.nav.border }]} />
      {design.nav.goldLine ? (
        <View style={[styles.goldLine, { backgroundColor: design.nav.goldLine }]} />
      ) : null}
      <View style={[styles.inner, { maxWidth: Math.min(width, 430) }]}>
        <View style={styles.row}>
          {TABS.map((tab) => {
            const selected = current === tab.key;
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) router.push(tab.route as never);
                }}
                style={({ pressed }) => [
                  styles.tab,
                  selected && { backgroundColor: design.nav.activePill },
                  selected && design.nav.activePillBorder
                    ? { borderWidth: 1, borderColor: design.nav.activePillBorder }
                    : null,
                  !selected && pressed && { opacity: 0.7 },
                ]}>
                <Ionicons
                  name={selected ? tab.activeIcon : tab.icon}
                  size={20}
                  color={selected ? design.nav.activeIcon : design.nav.inactiveIcon}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: selected ? design.nav.activeText : design.nav.inactiveText,
                      fontFamily: selected ? fonts.semibold : fonts.medium,
                      fontSize: 10.3 * scale,
                    },
                  ]}>
                  {tab.label}
                </Text>
                {selected && design.nav.activeDot ? (
                  <View style={[styles.dot, { backgroundColor: design.nav.activeDot }]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.homeIndicator, { backgroundColor: design.nav.homeIndicator }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  topBorder: { position: 'absolute', left: 0, right: 0, top: 0, height: 1 },
  goldLine: { position: 'absolute', left: 0, right: 0, top: 1, height: 1 },
  inner: { width: '100%', alignSelf: 'center' },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  tab: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: { letterSpacing: 0.1 },
  dot: {
    position: 'absolute',
    bottom: 2,
    width: 6,
    height: 2,
    borderRadius: 1,
  },
  homeIndicator: {
    width: 122,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 11,
    marginBottom: 9,
  },
});
