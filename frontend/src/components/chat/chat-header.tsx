import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PadiAvatar } from '@/components/padi-avatar';
import { fonts, useColors, useType } from '@/constants/theme';

export function ChatHeader({ onOpenMenu, menuOpen = false }: { onOpenMenu?: () => void; menuOpen?: boolean }) {
  const colors = useColors('chat');
  const type = useType();
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.header, {
      backgroundColor: colors.card, borderColor: colors.border,
      minHeight: width <= 850 ? 68 : 80, paddingHorizontal: width <= 850 ? 16 : Math.min(48, width * 0.035),
    }]}>
      {onOpenMenu && (
        <Pressable accessibilityRole="button" accessibilityLabel="Open PADI menu" accessibilityState={{ expanded: menuOpen }}
          onPress={onOpenMenu} style={styles.menu}>
          <Ionicons name="menu" size={22} color={colors.text} />
        </Pressable>
      )}
      <PadiAvatar framed size={width <= 520 ? 35 : 43} />
      <View>
        <Text style={[styles.name, { color: colors.text, fontSize: type.body * 1.35 }]}>PADI</Text>
        <Text style={{ color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption }}>Text chat</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, paddingVertical: 10 },
  menu: { width: 42, height: 44, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.serif, fontWeight: 'bold', letterSpacing: 1.2 },
});
