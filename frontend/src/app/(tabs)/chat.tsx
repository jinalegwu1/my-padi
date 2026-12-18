import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PadiAvatar } from '@/components/padi-avatar';
import { ChatHeader } from '@/components/chat/chat-header';
import { ChatLocation } from '@/components/chat/chat-location';
import { ChatSidebar } from '@/components/chat/chat-sidebar';
import { Composer } from '@/components/chat/composer';
import { MessageBubble } from '@/components/chat/message-bubble';
import { EmptyState } from '@/components/ui/empty-state';
import { fonts, spacing, useColors, useType } from '@/constants/theme';
import { useChat } from '@/hooks/use-chat';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { revokeSession } from '@/lib/api';
import { hasBackend } from '@/lib/config';
import { visibleChatMessages } from '@/lib/chat-context';
import { unregisterCurrentPushDevice } from '@/lib/push-notifications';
import { syncAccountCountry } from '@/lib/account-country';
import { clearSession, readSession, type AppSession } from '@/lib/session';
import type { Message, ResponseRating } from '@/types';

/**
 * The main conversation screen — the centre of the application.
 */
export default function ConversationScreen() {
  const router = useRouter();
  const focused = useIsFocused();
  const colors = useColors('chat');
  const type = useType();
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  const { messages, status, isThinking, sendError, sendWithResponse, greet, rateResponse, conversationID, historyFor, selectConversation, newChat } = useChat();
  const listRef = useRef<FlatList<Message>>(null);
  const [session, setSession] = useState<AppSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [signOutNotice, setSignOutNotice] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSavingID, setFeedbackSavingID] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const wide = width > 850;
  const [sidebarOpen, setSidebarOpen] = useState(wide);
  useEffect(() => setSidebarOpen(wide), [wide, session?.user.id]);
  const greetingAttempt = useRef<string | null>(null);
  useFocusEffect(
    useCallback(() => {
    let active = true;
    setSessionLoading(true);
    readSession()
      .then(async (current) => {
        let countryError: string | null = null;
        if (current) {
          try {
            await syncAccountCountry(current, false, true);
          } catch {
            countryError = 'Your country preference could not sync yet. PADI will retry later.';
          }
        }
        if (active) {
          setSession(current);
          setSessionError(countryError);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setSessionError('Session storage could not be read. Please reopen the app or sign in again.');
        }
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => {
      active = false;
    };
      }, []),
  );

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const handleSend = useCallback(
    async (text: string): Promise<boolean> => {
      const result = await sendWithResponse(text, session?.user.id);
      if (result.status === 'unauthorized') {
        setSession(null);
        router.push('/auth');
      }
      if (result.status === 'sent') {
        scrollToEnd();
      }
      return result.status === 'sent';
    },
    [router, scrollToEnd, sendWithResponse, session?.user.id],
  );

  const handleFeedback = useCallback(async (messageID: string, rating: ResponseRating) => {
    setFeedbackError(null);
    setFeedbackSavingID(messageID);
    try {
      await rateResponse(messageID, rating);
    } catch (error) {
      setFeedbackError(error instanceof Error ? error.message : 'PADI could not save your feedback. Please try again.');
    } finally {
      setFeedbackSavingID(current => current === messageID ? null : current);
    }
  }, [rateResponse]);

  const handleSignOut = useCallback(async () => {
    const current = session;
    let revokeFailed = false;
    let pushUnregisterFailed = false;
    if (current) {
      try {
        await unregisterCurrentPushDevice(current.token);
      } catch {
        pushUnregisterFailed = true;
      }
    }
    try {
      await clearSession();
    } catch {
      setSessionError('The saved session could not be cleared. Restart the app before signing in again.');
      setSession(null);
      return;
    }
    setSession(null);
    if (current) {
      try {
        await revokeSession(current.token);
      } catch {
        revokeFailed = true;
      }
    }
    if (revokeFailed || pushUnregisterFailed) {
      const notices = [
        pushUnregisterFailed ? 'Push notifications could not be disabled on the server.' : '',
        revokeFailed ? 'The server could not confirm session revocation; the session will expire automatically.' : '',
      ].filter(Boolean);
      setSignOutNotice(`You are signed out on this device. ${notices.join(' ')}`);
    }
  }, [session]);

  useEffect(() => {
    if (!session) { greetingAttempt.current = null; return; }
    if (!focused) return;
    const checkIn = session.user.id + '/' + conversationID;
    if (status !== 'ready' || isThinking || greetingAttempt.current === checkIn) return;
    const history = visibleChatMessages(messages, session.user.id);
    if (history.some(message => message.backendUserID === session.user.id || message.role === 'user')) return;
    greetingAttempt.current = checkIn;
    void greet(session.user.id, preferences.languageCode);
  }, [status, session, messages, conversationID, isThinking, greet, preferences.languageCode, focused]);

  if (status === 'loading') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.muted, fontSize: type.bodySmall }]}>
            {t('common.loading')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'error') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="cloud-offline-outline"
          title={t('common.error')}
          message="Your conversation could not be read from this phone."
          actionTitle={t('common.retry')}
          onAction={() => router.replace('/(tabs)/chat')}
        />
      </SafeAreaView>
    );
  }

  if (sessionLoading) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <ChatHeader />
        <ChatLocation />
        <View style={styles.gate}>
          <PadiAvatar size={64} framed />
          <Text accessibilityRole="header" style={[styles.gateTitle, { color: colors.text, fontSize: type.title * 1.5 }]}>Sign in to chat with PADI</Text>
          <Text style={[styles.gateMessage, { color: colors.muted, fontSize: type.body }]}>
            {sessionError ?? signOutNotice ?? (hasBackend
              ? 'Create an account or sign in with your phone number and password.'
              : 'Set EXPO_PUBLIC_API_URL to connect this app to the backend, then sign in.')}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/auth')} style={[styles.gateButton, { backgroundColor: colors.primary }]}>
            <Text style={{ fontFamily: fonts.semibold, color: colors.onPrimary }}>Continue to sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const sidebar = <ChatSidebar
        visible={sidebarOpen}
        wide={wide}
        displayName={session.user.full_name || preferences.displayName}
        onClose={() => setSidebarOpen(false)}
        history={sidebarOpen ? historyFor(session.user.id) : []}
        selectedID={conversationID}
        onOpenChat={id => { setFeedbackError(null); selectConversation(id); setSidebarOpen(wide); }}
        onNewChat={() => { setFeedbackError(null); newChat(); setSidebarOpen(wide); }}
        onSettings={() => { setSidebarOpen(false); router.push('/(tabs)/settings'); }}
        onMemory={() => { setSidebarOpen(false); router.push('/memory'); }}
        onDeviceActions={() => { setSidebarOpen(false); router.push('/device-actions'); }}
        onReminders={() => { setSidebarOpen(false); router.push('/(tabs)/reminders'); }}
        onWeather={() => { setSidebarOpen(false); router.push('/weather'); }}
        onSignOut={() => { setSidebarOpen(false); void handleSignOut(); }}
      />;

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}>
      <View style={styles.app}>
        {sidebar}
        <View style={styles.main}>
          <ChatHeader onOpenMenu={() => setSidebarOpen(true)} menuOpen={sidebarOpen} />
          <ChatLocation key={session.user.id} />
          <KeyboardAvoidingView
            style={styles.thread}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
            <FlatList
              accessibilityLabel="Conversation messages"
              ref={listRef}
              data={visibleChatMessages(messages, session.user.id)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <MessageBubble
                  message={item}
                  author={item.role === 'user' ? t('chat.you') : t('chat.title')}
                  feedbackLabels={{
                    helpful: t('chat.feedback.helpful'),
                    not_helpful: t('chat.feedback.notHelpful'),
                    liked_humour: t('chat.feedback.likedHumour'),
                    unwanted_humour: t('chat.feedback.unwantedHumour'),
                  }}
                  feedbackSaving={feedbackSavingID === item.id}
                  onFeedback={handleFeedback}
                />
              )}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={scrollToEnd}
            />

            {sendError || feedbackError ? (
              <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                {sendError || feedbackError}
              </Text>
            ) : null}

            <Composer
              key={conversationID}
              onSend={handleSend}
              placeholder={t('chat.placeholder')}
              sendLabel={t('chat.send')}
              disabled={isThinking}
            />
            {Platform.OS === 'web' && width > 520 && (
              <Text style={[styles.keyboardHelp, { color: colors.muted, fontSize: type.micro }]}>
                Enter to send · Shift + Enter for a new line
              </Text>
            )}
          </KeyboardAvoidingView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  loadingText: { fontFamily: fonts.regular },
  app: { flex: 1, flexDirection: 'row' },
  main: { flex: 1, minWidth: 0 },
  thread: { width: '100%', maxWidth: 768, flex: 1, alignSelf: 'center' },
  list: { paddingHorizontal: spacing.base, paddingTop: spacing.xl, gap: 26, paddingBottom: spacing.base },
  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: spacing.lg },
  gateTitle: { fontFamily: fonts.heading, textAlign: 'center' },
  gateMessage: { fontFamily: fonts.regular, lineHeight: 25, textAlign: 'center', maxWidth: 416 },
  gateButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 22, borderRadius: 30 },
  keyboardHelp: { fontFamily: fonts.regular, textAlign: 'center', paddingBottom: 12 },
  footer: { paddingTop: spacing.md, alignItems: 'center' },
  notice: { fontFamily: fonts.regular, textAlign: 'center' },
  error: { paddingHorizontal: spacing.base, paddingVertical: spacing.xs, fontFamily: fonts.medium, textAlign: 'center' },
});
