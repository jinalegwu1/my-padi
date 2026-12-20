import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PadiLogo } from '@/components/padi-logo';
import { AppHeader } from '@/components/chat/app-header';
import { BottomNav } from '@/components/chat/bottom-nav';
import { ChatBackground } from '@/components/chat/chat-background';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Sheet } from '@/components/ui/sheet';
import { fonts, spacing, useChatDesign, useColors, useType } from '@/constants/theme';
import { useChat } from '@/hooks/use-chat';
import { usePreferences } from '@/hooks/use-preferences';
import { formatConversationTime, groupConversationsByDay } from '@/lib/history';
import { readSession, subscribeSession, type AppSession } from '@/lib/session';
import type { ConversationSummary } from '@/types';

const NAV_HEIGHT = 84;
const COLUMN_WIDTH = 430;

function CardSurface({
  children,
  style,
  radius,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius: number;
}) {
  const design = useChatDesign();
  const surface = [
    styles.surface,
    { borderColor: design.card.border, borderRadius: radius },
    style,
  ];

  if (design.card.gradient) {
    return (
      <LinearGradient
        colors={design.card.gradient as unknown as readonly [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={surface}>
        {children}
      </LinearGradient>
    );
  }

  return <View style={[surface, { backgroundColor: design.card.background }]}>{children}</View>;
}

function ConversationCard({
  conversation,
  manageMode,
  onOpen,
  onMore,
  onRename,
  onDelete,
}: {
  conversation: ConversationSummary;
  manageMode: boolean;
  onOpen: () => void;
  onMore: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const radius = design.premium ? 18 : 16;
  const iconGradient = design.card.iconTileGradient;

  return (
    <CardSurface radius={radius} style={styles.card}>
      {design.premium && design.card.goldEdge ? (
        <View style={[styles.goldEdge, { backgroundColor: design.card.goldEdge }]} />
      ) : null}

      <View style={styles.cardRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open conversation ${conversation.title}`}
          onPress={onOpen}
          style={({ pressed }) => [styles.cardMain, pressed && { opacity: 0.72 }]}>
          <View style={[styles.iconTile, { backgroundColor: design.card.iconTile }]}>
            {iconGradient ? (
              <LinearGradient
                colors={iconGradient as unknown as readonly [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <Ionicons name="chatbubble-ellipses-outline" size={17} color={design.card.icon} />
          </View>

          <View style={styles.cardText}>
            <View style={styles.cardTopRow}>
              <Text
                numberOfLines={1}
                style={[
                  styles.cardTitle,
                  { color: design.card.title, fontSize: 12.5 * scale },
                ]}>
                {conversation.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.cardTime, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                {formatConversationTime(conversation.updatedAt)}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[styles.cardPreview, { color: design.card.muted, fontSize: 10.8 * scale }]}>
              {conversation.preview}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={15}
            color={design.card.muted}
            style={styles.chevron}
          />
        </Pressable>

        {!manageMode ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`More options for ${conversation.title}`}
            onPress={onMore}
            hitSlop={6}
            style={({ pressed }) => [
              styles.moreButton,
              {
                backgroundColor: design.premium ? design.nav.activePill : 'transparent',
                borderColor: design.premium ? design.nav.activePillBorder ?? design.card.border : 'transparent',
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <Ionicons
              name="ellipsis-horizontal"
              size={16}
              color={design.premium ? design.nav.activeText : design.card.muted}
            />
          </Pressable>
        ) : null}
      </View>

      {manageMode ? (
        <View style={[styles.manageRow, { borderTopColor: design.card.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Rename ${conversation.title}`}
            onPress={onRename}
            style={({ pressed }) => [styles.manageAction, pressed && { opacity: 0.7 }]}>
            <Ionicons name="create-outline" size={15} color={design.identityPill.text} />
            <Text style={[styles.manageLabel, { color: design.identityPill.text, fontSize: 10.8 * scale }]}>
              Rename
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${conversation.title}`}
            onPress={onDelete}
            style={({ pressed }) => [styles.manageAction, pressed && { opacity: 0.7 }]}>
            <Ionicons name="trash-outline" size={15} color={design.error.text} />
            <Text style={[styles.manageLabel, { color: design.error.text, fontSize: 10.8 * scale }]}>
              Delete
            </Text>
          </Pressable>
        </View>
      ) : null}
    </CardSurface>
  );
}

function PreviousEmptyCard({ onStart }: { onStart: () => void }) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const iconGradient = design.card.iconTileGradient;

  return (
    <CardSurface radius={design.premium ? 22 : 18} style={styles.emptyCard}>
      {design.premium && design.card.goldEdge ? (
        <View style={[styles.emptyGoldHairline, { backgroundColor: design.card.goldEdge }]} />
      ) : null}

      <View style={[styles.emptyIconTile, { backgroundColor: design.card.iconTile }]}>
        {iconGradient ? (
          <LinearGradient
            colors={iconGradient as unknown as readonly [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <Ionicons name="star" size={18} color={design.card.icon} />
      </View>

      <View style={styles.emptyBody}>
        <Text
          style={[styles.emptyCardTitle, { color: design.card.title, fontSize: 12.3 * scale }]}>
          No older conversations yet
        </Text>
        <Text
          style={[
            styles.emptyCardText,
            { color: design.card.muted, fontSize: 10 * scale, lineHeight: 15 * scale },
          ]}>
          Your past chats will appear here when needed.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Start a new chat"
          onPress={onStart}
          style={({ pressed }) => [
            styles.emptyAction,
            {
              backgroundColor: design.composer.sendGradient ? undefined : design.nav.activePill,
              borderColor: design.premium ? design.membership.cardBorder : 'transparent',
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          {design.composer.sendGradient ? (
            <LinearGradient
              colors={design.composer.sendGradient as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <Ionicons
            name="add"
            size={12}
            color={design.premium ? design.membership.cardIcon : design.nav.activeText}
          />
          <Text
            style={[
              styles.emptyActionLabel,
              {
                color: design.premium ? design.membership.cardIcon : design.nav.activeText,
                fontSize: 9.6 * scale,
              },
            ]}>
            Start a new chat
          </Text>
        </Pressable>
      </View>
    </CardSurface>
  );
}

/**
 * Chat History — real account conversations, grouped by day, with search,
 * opening, renaming and deletion. No sample or demo conversations are shown.
 */
export default function HistoryScreen() {
  const router = useRouter();
  const design = useChatDesign();
  const colors = useColors();
  const type = useType();
  const insets = useSafeAreaInsets();
  const { preferences } = usePreferences();
  const { historyFor, selectConversation, newChat, renameConversation, deleteConversation } = useChat();

  const [session, setSession] = useState<AppSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [manageMode, setManageMode] = useState(false);
  const [menuFor, setMenuFor] = useState<ConversationSummary | null>(null);
  const [renameFor, setRenameFor] = useState<ConversationSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteFor, setDeleteFor] = useState<ConversationSummary | null>(null);
  const [, setTick] = useState(0);

  const loadSession = useCallback(() => {
    let active = true;
    readSession()
      .then((current) => {
        if (active) setSession(current);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      setTick((value) => value + 1);
      const unsubscribe = subscribeSession(() => {
        void readSession().then(setSession).catch(() => setSession(null));
      });
      const cancel = loadSession();
      return () => {
        cancel();
        unsubscribe();
      };
    }, [loadSession]),
  );

  const conversations = session ? historyFor(session.user.id) : [];
  const normalizedQuery = query.replace(/\s+/g, ' ').trim().toLowerCase();
  const filtered = normalizedQuery
    ? conversations.filter((conversation) =>
        `${conversation.title} ${conversation.preview} ${conversation.searchText}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : conversations;
  const groups = groupConversationsByDay(filtered);
  const totalMatches = groups.today.length + groups.yesterday.length + groups.previous.length;
  const hasAnyConversations = conversations.length > 0;

  const openConversation = (id: string) => {
    selectConversation(id);
    router.push('/(tabs)/chat');
  };

  const startNewChat = () => {
    newChat();
    router.push('/(tabs)/chat');
  };

  const openRename = (conversation: ConversationSummary) => {
    setRenameFor(conversation);
    setRenameValue(conversation.title);
  };

  const saveRename = () => {
    if (!renameFor || !session) return;
    renameConversation(session.user.id, renameFor.id, renameValue);
    setRenameFor(null);
  };

  const confirmDelete = () => {
    if (deleteFor && session) {
      deleteConversation(session.user.id, deleteFor.id);
    }
    setDeleteFor(null);
  };

  const manageBackground = design.premium
    ? design.scheme === 'dark'
      ? design.card.gradient?.[1] ?? design.card.background
      : design.identityPill.background
    : design.card.iconTile;
  const manageText = design.premium ? design.identityPill.text : design.header.optionsIcon;
  const searchRadius = design.premium ? 18 : 16;
  const navSpace = NAV_HEIGHT + insets.bottom;

  const renderGroup = (label: string, items: ConversationSummary[]) => (
    <View key={label} style={styles.group}>
      <Text
        style={[
          styles.dayLabel,
          { color: design.identityPill.text, fontSize: 9.4 * (preferences.textScale ?? 1) },
        ]}>
        {label}
      </Text>
      {items.map((conversation) => (
        <ConversationCard
          key={conversation.id}
          conversation={conversation}
          manageMode={manageMode}
          onOpen={() => openConversation(conversation.id)}
          onMore={() => setMenuFor(conversation)}
          onRename={() => openRename(conversation)}
          onDelete={() => setDeleteFor(conversation)}
        />
      ))}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: design.background }]}>
      <ChatBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.column, { maxWidth: COLUMN_WIDTH }]}>
          <AppHeader
            title="Chat History"
            subtitle={design.premium ? 'Your private archive' : 'Pick up where you left off'}
            rightAction={session ? 'plus' : 'none'}
            rightAccessibilityLabel="New chat"
            onRightPress={startNewChat}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: navSpace + 26 }]}>
            <View
              style={[
                styles.search,
                {
                  backgroundColor: design.card.background,
                  borderColor: design.card.border,
                  borderRadius: searchRadius,
                },
              ]}>
              <Ionicons
                name="search"
                size={18}
                color={design.premium ? design.identityPill.text : design.card.muted}
              />
              <TextInput
                accessibilityLabel="Search conversations"
                placeholder="Search conversations"
                placeholderTextColor={design.composer.placeholder}
                value={query}
                onChangeText={setQuery}
                style={[
                  styles.searchInput,
                  {
                    color: design.composer.inputText,
                    fontSize: 12.5 * (preferences.textScale ?? 1),
                  },
                ]}
                returnKeyType="search"
              />
              {query ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setQuery('')}
                  hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={design.card.muted} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.sectionRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: design.card.title,
                    fontSize: 14.2 * (preferences.textScale ?? 1),
                  },
                ]}>
                Recent conversations
              </Text>
              {session && hasAnyConversations ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={manageMode ? 'Done managing conversations' : 'Manage conversations'}
                  accessibilityState={{ selected: manageMode }}
                  onPress={() => setManageMode((value) => !value)}
                  style={({ pressed }) => [
                    styles.managePill,
                    {
                      backgroundColor: manageBackground,
                      borderColor: design.card.border,
                      opacity: pressed ? 0.76 : 1,
                    },
                  ]}>
                  <Text style={[styles.managePillText, { color: manageText, fontSize: 10 }]}>
                    {manageMode ? 'Done' : 'Manage'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {loading ? (
              <View style={styles.centerBlock}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : !session ? (
              <View style={styles.centerBlock}>
                <PadiLogo size={64} />
                <Text style={[styles.emptyStateTitle, { color: design.card.title, fontSize: type.subheading }]}>
                  Sign in to see your chat history
                </Text>
                <Text style={[styles.emptyStateText, { color: design.card.muted, fontSize: type.caption }]}>
                  Your conversations are private to your account.
                </Text>
                <View style={styles.emptyStateButton}>
                  <Button title="Continue to sign in" onPress={() => router.push('/auth')} />
                </View>
              </View>
            ) : !hasAnyConversations ? (
              <View style={styles.centerBlock}>
                <PadiLogo size={64} />
                <Text style={[styles.emptyStateTitle, { color: design.card.title, fontSize: type.subheading }]}>
                  No conversations yet
                </Text>
                <Text style={[styles.emptyStateText, { color: design.card.muted, fontSize: type.caption }]}>
                  Start a chat and PADI will keep it here for you.
                </Text>
                <View style={styles.emptyStateButton}>
                  <Button title="Start a new chat" onPress={startNewChat} />
                </View>
              </View>
            ) : normalizedQuery && totalMatches === 0 ? (
              <View style={styles.centerBlock}>
                <Text style={[styles.emptyStateTitle, { color: design.card.title, fontSize: type.subheading }]}>
                  No conversations match your search
                </Text>
                <Text style={[styles.emptyStateText, { color: design.card.muted, fontSize: type.caption }]}>
                  Try a different word or clear the search.
                </Text>
              </View>
            ) : (
              <>
                {groups.today.length > 0 ? renderGroup('TODAY', groups.today) : null}
                {groups.yesterday.length > 0 ? renderGroup('YESTERDAY', groups.yesterday) : null}
                {groups.previous.length > 0 ? renderGroup('PREVIOUS', groups.previous) : null}
                {!normalizedQuery && groups.previous.length === 0 ? (
                  <View style={styles.group}>
                    <Text
                      style={[
                        styles.dayLabel,
                        { color: design.identityPill.text, fontSize: 9.4 * (preferences.textScale ?? 1) },
                      ]}>
                      PREVIOUS
                    </Text>
                    <PreviousEmptyCard onStart={startNewChat} />
                  </View>
                ) : null}
              </>
            )}

            <View style={styles.privacyNote}>
              <Ionicons name="shield-checkmark-outline" size={13} color={design.card.muted} />
              <Text style={[styles.privacyText, { color: design.card.muted }]}>
                Your conversations stay private to you
              </Text>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
      <BottomNav />

      <Sheet
        visible={!!menuFor}
        title={menuFor?.title ?? 'Conversation'}
        subtitle="Manage this conversation"
        onClose={() => setMenuFor(null)}
        scroll={false}>
        <View style={styles.menuList}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rename conversation"
            onPress={() => {
              const conversation = menuFor;
              setMenuFor(null);
              if (conversation) openRename(conversation);
            }}
            style={({ pressed }) => [
              styles.menuItem,
              { borderColor: design.card.border, opacity: pressed ? 0.72 : 1 },
            ]}>
            <Ionicons name="create-outline" size={18} color={design.identityPill.text} />
            <Text style={[styles.menuLabel, { color: design.card.title }]}>Rename</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete conversation"
            onPress={() => {
              const conversation = menuFor;
              setMenuFor(null);
              if (conversation) setDeleteFor(conversation);
            }}
            style={({ pressed }) => [
              styles.menuItem,
              { borderColor: design.card.border, opacity: pressed ? 0.72 : 1 },
            ]}>
            <Ionicons name="trash-outline" size={18} color={design.error.text} />
            <Text style={[styles.menuLabel, { color: design.error.text }]}>Delete</Text>
          </Pressable>
        </View>
      </Sheet>

      <Sheet
        visible={!!renameFor}
        title="Rename conversation"
        subtitle={renameFor?.preview}
        onClose={() => setRenameFor(null)}
        scroll={false}
        footer={
          <Button
            title="Save name"
            onPress={saveRename}
            disabled={!renameValue.trim()}
          />
        }>
        <TextInput
          accessibilityLabel="Conversation name"
          value={renameValue}
          onChangeText={setRenameValue}
          placeholder="Conversation name"
          placeholderTextColor={design.composer.placeholder}
          maxLength={70}
          autoFocus
          style={[
            styles.renameInput,
            {
              backgroundColor: design.card.background,
              borderColor: design.card.border,
              color: design.card.title,
              fontSize: 14,
            },
          ]}
        />
      </Sheet>

      <ConfirmDialog
        visible={!!deleteFor}
        title="Delete conversation?"
        message={
          deleteFor
            ? `“${deleteFor.title}” will be removed from your chat history.`
            : ''
        }
        confirmTitle="Delete"
        cancelTitle="Cancel"
        destructive
        onCancel={() => setDeleteFor(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  content: { paddingHorizontal: spacing.base, paddingTop: 14, gap: 10 },
  search: {
    height: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    paddingVertical: 8,
    fontFamily: fonts.regular,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 6,
  },
  sectionTitle: { flex: 1, fontFamily: fonts.heading },
  managePill: {
    width: 72,
    height: 24,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  managePillText: { fontFamily: fonts.semibold },
  group: { gap: 8 },
  dayLabel: { fontFamily: fonts.semibold, letterSpacing: 1.05, marginTop: 6, marginLeft: 2 },
  surface: { borderWidth: 1, overflow: 'hidden' },
  card: { minHeight: 66 },
  goldEdge: {
    position: 'absolute',
    left: 0,
    top: 16,
    width: 3,
    height: 34,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingLeft: 12,
    paddingRight: 8,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardText: { flex: 1, minWidth: 0, gap: 3 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontFamily: fonts.semibold },
  cardTime: { fontFamily: fonts.medium, textAlign: 'right' },
  cardPreview: { fontFamily: fonts.regular },
  chevron: { opacity: 0.72, marginLeft: 2 },
  moreButton: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  manageRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 18,
  },
  manageAction: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 },
  manageLabel: { fontFamily: fonts.semibold },
  emptyCard: { minHeight: 112, padding: 16, flexDirection: 'row', gap: 12 },
  emptyGoldHairline: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: 0,
    height: 1,
    opacity: 0.35,
  },
  emptyIconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 2,
  },
  emptyBody: { flex: 1, minWidth: 0, gap: 3 },
  emptyCardTitle: { fontFamily: fonts.semibold },
  emptyCardText: { fontFamily: fonts.regular },
  emptyAction: {
    alignSelf: 'flex-start',
    minHeight: 26,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  emptyActionLabel: { fontFamily: fonts.semibold },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 20,
    gap: 10,
  },
  emptyStateTitle: { fontFamily: fonts.heading, textAlign: 'center' },
  emptyStateText: { fontFamily: fonts.regular, textAlign: 'center', lineHeight: 20 },
  emptyStateButton: { alignSelf: 'stretch', marginTop: 8 },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  privacyText: { fontFamily: fonts.regular, fontSize: 9.6 },
  menuList: { gap: 8 },
  menuItem: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuLabel: { fontFamily: fonts.semibold, fontSize: 13 },
  renameInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.regular,
  },
});
