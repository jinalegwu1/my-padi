import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PadiAvatar } from '@/components/padi-avatar';
import { brand, fonts, useColors, useType } from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  visible: boolean;
  wide: boolean;
  displayName: string;
  onClose: () => void;
  onNewChat: () => void;
  history: { id: string; title: string; updatedAt: number }[];
  selectedID: string;
  onOpenChat: (id: string) => void;
  onSettings: () => void;
  onMemory: () => void;
  onDeviceActions: () => void;
  onReminders: () => void;
  onWeather: () => void;
  onSignOut: () => void;
};

export function ChatSidebar({
  visible, wide,
  displayName,
  onClose,
  onNewChat,
  history, selectedID, onOpenChat,
  onSettings,
  onMemory,
  onDeviceActions,
  onReminders,
  onWeather,
  onSignOut,
}: Props) {
  const colors = useColors('chat');
  const type = useType();
  const items: { title: string; icon: IconName; onPress: () => void }[] = [
    { title: 'Settings', icon: 'settings-outline', onPress: onSettings },
    { title: 'Memory', icon: 'sparkles-outline', onPress: onMemory },
    { title: 'Reminders', icon: 'alarm-outline', onPress: onReminders },
    { title: 'Device actions', icon: 'apps-outline', onPress: onDeviceActions },
    { title: 'Weather', icon: 'partly-sunny-outline', onPress: onWeather },
  ];

  if (!visible) return null;
  const drawer = (
    <SafeAreaView edges={['left', 'bottom']} style={[styles.drawer, {
      backgroundColor: colors.scheme === 'dark' ? '#102c25' : brand.panel,
    }]}>
      <View style={styles.brandRow}>
        <PadiAvatar size={41} />
        <Text style={styles.wordmark}>PADI</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={styles.close}>
          <Ionicons name="close" size={22} color={brand.panelMuted} />
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="New chat. Start a fresh conversation" onPress={onNewChat} style={styles.newChat}>
        <Ionicons name="create-outline" size={18} color={brand.ink} />
        <Text style={[styles.label, { color: brand.ink, fontFamily: fonts.semibold }]}>New chat</Text>
      </Pressable>
      <ScrollView style={styles.body} contentContainerStyle={styles.sections} keyboardShouldPersistTaps="handled">
        <View style={styles.history}>
          <Text accessibilityRole="header" style={[styles.label, { color: brand.panelMuted, fontFamily: fonts.heading }]}>Chat history</Text>
          {!history.length && <Text style={styles.empty}>Your conversations will appear here.</Text>}
          {history.map(chat => (
            <Pressable key={chat.id} accessibilityRole="button" accessibilityState={{ selected: chat.id === selectedID }}
              onPress={() => onOpenChat(chat.id)} style={[styles.item, chat.id === selectedID && styles.selected]}>
              <Text numberOfLines={1} style={[styles.label, { fontSize: type.bodySmall }]}>{chat.title}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.links}>
          {items.map(item => (
            <Pressable key={item.title} accessibilityRole="button" accessibilityLabel={item.title}
              onPress={item.onPress} style={styles.item}>
              <Ionicons name={item.icon} size={18} color={brand.panelText} />
              <Text style={[styles.label, { fontSize: type.bodySmall }]}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={styles.account}>
        <Text numberOfLines={1} style={[styles.label, { flex: 1, fontSize: type.caption }]}>{displayName}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={onSignOut} style={styles.item}>
          <Ionicons name="log-out-outline" size={16} color={brand.panelMuted} />
          <Text style={[styles.label, { color: brand.panelMuted, fontSize: type.caption }]}>Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
  if (wide) return drawer;
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay} edges={['top']}>
        {drawer}
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss menu" style={styles.backdrop} onPress={onClose} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(11,32,27,0.44)' },
  backdrop: { flex: 1 },
  drawer: { width: 288, maxWidth: '82%', paddingVertical: 20, paddingHorizontal: 18, gap: 16 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordmark: { flex: 1, color: brand.panelGold, fontFamily: fonts.heading, fontSize: 32, letterSpacing: 2.2 },
  close: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  label: { color: brand.panelText, fontFamily: fonts.regular, fontSize: 14 },
  newChat: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: brand.panelGold, paddingHorizontal: 16, borderRadius: 13 },
  body: { flex: 1 },
  sections: { flexGrow: 1 },
  history: { flexGrow: 1, gap: 4, padding: 4 },
  empty: { marginVertical: 8, color: brand.panelMuted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 21 },
  selected: { backgroundColor: 'rgba(255,255,255,0.09)' },
  links: { borderTopWidth: 1, borderColor: '#426257', paddingTop: 10 },
  item: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 8, borderRadius: 7 },
  account: { borderTopWidth: 1, borderColor: '#426257', paddingTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
