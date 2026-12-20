import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PadiLogo } from '@/components/padi-logo';
import { fonts, useChatDesign } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  visible: boolean;
  wide?: boolean;
  displayName: string;
  onClose: () => void;
  onNewChat: () => void;
  history: { id: string; title: string; updatedAt: number }[];
  selectedID: string;
  onOpenChat: (id: string) => void;
  onOpenHistory: () => void;
  onSettings: () => void;
  onMemory: () => void;
  onDeviceActions: () => void;
  onReminders: () => void;
  onWeather: () => void;
  onSignOut: () => void;
};

/** Conversation menu opened from the approved header options button. */
export function ChatSidebar({
  visible,
  displayName,
  onClose,
  onNewChat,
  history,
  selectedID,
  onOpenChat,
  onOpenHistory,
  onSettings,
  onMemory,
  onDeviceActions,
  onReminders,
  onWeather,
  onSignOut,
}: Props) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;

  const items: { title: string; icon: IconName; onPress: () => void }[] = [
    { title: 'Chat history', icon: 'time-outline', onPress: onOpenHistory },
    { title: 'Settings', icon: 'settings-outline', onPress: onSettings },
    { title: 'Memory', icon: 'sparkles-outline', onPress: onMemory },
    { title: 'Reminders', icon: 'alarm-outline', onPress: onReminders },
    { title: 'Device actions', icon: 'apps-outline', onPress: onDeviceActions },
    { title: 'Weather', icon: 'partly-sunny-outline', onPress: onWeather },
  ];

  const surface = design.premium ? design.nav.surface : design.card.background;
  const text = design.premium ? design.nav.activeText : design.card.title;
  const muted = design.premium ? design.nav.inactiveText : design.card.muted;
  const line = design.premium ? design.nav.border : design.card.border;

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: design.overlay }]}>
        <SafeAreaView
          edges={['top', 'bottom', 'left']}
          style={[styles.drawer, { backgroundColor: surface, borderColor: line }]}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.logoWrap,
                {
                  borderColor: design.premium ? design.header.logoRing ?? design.header.subtitle : line,
                  backgroundColor: design.premium ? design.nav.activePill : design.card.iconTile,
                },
              ]}>
              <PadiLogo size={30} />
            </View>
            <View style={styles.brandText}>
              <Text style={[styles.wordmark, { color: text, fontFamily: fonts.heading, fontSize: 18 * scale }]}>
                PADI
              </Text>
              <Text numberOfLines={1} style={[styles.brandSub, { color: muted, fontSize: 10.5 * scale }]}>
                {design.premium ? 'Your private digital confidant' : 'Your personal digital best friend'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              onPress={onClose}
              hitSlop={8}
              style={styles.close}>
              <Ionicons name="close" size={22} color={muted} />
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New chat. Start a fresh conversation"
            onPress={onNewChat}
            style={({ pressed }) => [
              styles.newChat,
              {
                backgroundColor: design.nav.activePill,
                borderColor: design.nav.activePillBorder ?? design.nav.activePill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Ionicons name="create-outline" size={18} color={design.nav.activeText} />
            <Text style={[styles.newChatLabel, { color: design.nav.activeText, fontSize: 13 * scale }]}>
              New chat
            </Text>
          </Pressable>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.sections}
            keyboardShouldPersistTaps="handled">
            <View style={styles.history}>
              <Text style={[styles.sectionTitle, { color: muted, fontSize: 10 * scale }]}>
                CHAT HISTORY
              </Text>
              {!history.length ? (
                <Text style={[styles.empty, { color: muted, fontSize: 12 * scale }]}>
                  Your conversations will appear here.
                </Text>
              ) : null}
              {history.map((chat) => {
                const selected = chat.id === selectedID;
                return (
                  <Pressable
                    key={chat.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => onOpenChat(chat.id)}
                    style={({ pressed }) => [
                      styles.item,
                      selected && {
                        backgroundColor: design.premium ? design.nav.activePill : design.card.iconTile,
                        borderColor: design.premium ? design.nav.activePillBorder ?? line : line,
                      },
                      pressed && { opacity: 0.75 },
                    ]}>
                    <Ionicons
                      name="chatbubble-outline"
                      size={15}
                      color={selected ? design.nav.activeText : muted}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.itemLabel,
                        {
                          color: selected ? design.nav.activeText : text,
                          fontFamily: selected ? fonts.semibold : fonts.medium,
                          fontSize: 12.4 * scale,
                        },
                      ]}>
                      {chat.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.links, { borderTopColor: line }]}>
              {items.map((item) => (
                <Pressable
                  key={item.title}
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                  onPress={item.onPress}
                  style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
                  <Ionicons name={item.icon} size={18} color={muted} />
                  <Text style={[styles.linkLabel, { color: text, fontSize: 12.8 * scale }]}>
                    {item.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <View style={[styles.account, { borderTopColor: line }]}>
            <Text numberOfLines={1} style={[styles.accountName, { color: muted, fontSize: 11.5 * scale }]}>
              {displayName || 'PADI account'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={onSignOut}
              style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.7 }]}>
              <Ionicons name="log-out-outline" size={16} color={muted} />
              <Text style={{ color: muted, fontFamily: fonts.medium, fontSize: 11.5 * scale }}>
                Sign out
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss menu"
          style={styles.backdrop}
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row' },
  drawer: {
    width: 326,
    maxWidth: '86%',
    height: '100%',
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 14,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { flex: 1, minWidth: 0, gap: 1 },
  wordmark: { letterSpacing: 1.4 },
  brandSub: { fontFamily: fonts.regular },
  close: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  newChat: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  newChatLabel: { fontFamily: fonts.semibold },
  body: { flex: 1 },
  sections: { flexGrow: 1, paddingBottom: 12 },
  history: { gap: 4 },
  sectionTitle: { fontFamily: fonts.semibold, letterSpacing: 0.8, marginBottom: 2 },
  empty: { fontFamily: fonts.regular, lineHeight: 18, paddingVertical: 6 },
  item: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemLabel: { flex: 1 },
  links: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12, paddingTop: 10, gap: 2 },
  link: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  linkLabel: { fontFamily: fonts.medium },
  account: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    paddingBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  accountName: { flex: 1, fontFamily: fonts.medium },
  signOut: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  backdrop: { flex: 1 },
});
