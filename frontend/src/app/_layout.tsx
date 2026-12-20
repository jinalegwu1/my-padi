import {
  DMSans_400Regular,
  DMSans_400Regular_Italic,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from '@expo-google-fonts/dm-sans';
import { Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fonts, useChatDesign } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';
import { usePushDeviceLifecycle } from '@/hooks/use-push-device-lifecycle';
import { PreferencesProvider } from '@/hooks/use-preferences';
import { ChatProvider, useChat } from '@/state/chat-context';
import { MemoryProvider } from '@/state/memory-context';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Applies the user's appearance choice to the navigation theme. */
function ThemedStack() {
  const router = useRouter();
  const { newChat } = useChat();
  const system = useColorScheme();
  const { preferences, status } = usePreferences();
  const design = useChatDesign();
  usePushDeviceLifecycle(preferences.languageCode);
  const mode = preferences.appearance;
  const scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: design.background,
      card: design.card.background,
      text: design.card.title,
      border: design.card.border,
      primary: design.nav.activePill,
    },
  };

  useEffect(() => {
    let lastResponseID: string | null = null;
    const openNotification = (response: Notifications.NotificationResponse) => {
      const request = response.notification.request;
      const responseID = request.identifier + '/' + response.notification.date;
      if (responseID === lastResponseID) return;
      lastResponseID = responseID;
      const data = request.content.data;
      if (data?.kind === 'padi_check_in') {
        newChat();
        router.push('/(tabs)/chat');
        void Notifications.clearLastNotificationResponseAsync().catch(() => {});
      }
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(openNotification);
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => { if (response) openNotification(response); })
      .catch(() => console.warn('PADI could not process the last notification response.'));
    return () => subscription.remove();
  }, [router, newChat]);

  if (status === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: design.background,
        }}>
        <ActivityIndicator color={scheme === 'dark' ? design.topAccent : design.nav.activePill} />
      </View>
    );
  }

  return (
    <ThemeProvider value={navTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="memory" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="device-actions" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="weather" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="auth" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="+not-found"
          options={{ headerShown: true, title: 'Not found', headerTitleStyle: { fontFamily: fonts.heading } }}
        />
      </Stack>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const system = useColorScheme();
  const scheme = system === 'dark' ? 'dark' : 'light';
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_400Regular_Italic,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || __DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    void navigator.serviceWorker.register('/service-worker.js').catch((error: unknown) => {
      console.warn('PADI could not register its offline web app support.', error);
    });
  }, []);

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: scheme === 'dark' ? '#171211' : '#FBF9F2',
        }}>
        <ActivityIndicator color={scheme === 'dark' ? '#D8B45C' : '#5C091A'} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <MemoryProvider>
          <ChatProvider>
            <ThemedStack />
          </ChatProvider>
        </MemoryProvider>
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}
