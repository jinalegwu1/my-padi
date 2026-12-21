import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/chat/app-header';
import { BottomNav } from '@/components/chat/bottom-nav';
import { ChatBackground } from '@/components/chat/chat-background';
import { RadialGlow } from '@/components/chat/radial-glow';
import { MemoryConsentDialog } from '@/components/memory/memory-consent-dialog';
import { CountryPicker } from '@/components/onboarding/country-picker';
import { LanguagePicker } from '@/components/onboarding/language-picker';
import { PasswordSettings } from '@/components/settings/password-settings';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SettingRow, SettingsGroup, SwitchRow } from '@/components/ui/rows';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Sheet } from '@/components/ui/sheet';
import { fonts, spacing, useChatDesign, useColors, useType } from '@/constants/theme';
import { findCountry } from '@/data/countries';
import { LANGUAGES, languageLabel } from '@/data/languages';
import { useCheckInPreferences } from '@/hooks/use-check-in-preferences';
import { useMemory } from '@/hooks/use-memory';
import { usePersonalityPreferences } from '@/hooks/use-personality-preferences';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import {
  normalizeEntitlement,
  sessionEntitlement,
  syncAccountEntitlement,
} from '@/lib/account-entitlement';
import { selectAccountCountry, syncAccountCountry } from '@/lib/account-country';
import { formatTimeLabel, timeSlots } from '@/lib/date';
import {
  clearTemporaryCache,
  notificationsSummary,
  openDeviceSettings,
  readPermissionSummary,
  requestPermission,
  storageSummary,
  supportsAppSounds,
  supportsHaptics,
  supportsOpenDeviceSettings,
  triggerAppSound,
  triggerHapticFeedback,
  updateNotificationChannelPreferences,
  type DevicePermissionSummary,
  type DeviceStorageSummary,
} from '@/lib/device-controls';
import { readSession, subscribeSession, type AppSession } from '@/lib/session';
import type {
  AppearanceMode,
  CheckInPreferences,
  CheckInPreferencesPatch,
  ResponsePresentation,
} from '@/types';

type CheckInTimeTarget = 'morning_time' | 'afternoon_time' | 'evening_time' | 'quiet_hours_start' | 'quiet_hours_end';
type IconName = ComponentProps<typeof Ionicons>['name'];

const NAV_HEIGHT = 84;
const COLUMN_WIDTH = 430;
const FEATURED_LANGUAGE_CODES = ['en-NG', 'en-GB', 'en-US', 'pcm-NG'];
const APPEARANCE_OPTIONS: { value: AppearanceMode; label: string }[] = [
  { value: 'light', label: 'Light Mode' },
  { value: 'dark', label: 'Dark Mode' },
  { value: 'system', label: 'System default' },
];
const CHECK_IN_SLOTS = [
  ['morning', 'morning_enabled', 'morning_time'],
  ['afternoon', 'afternoon_enabled', 'afternoon_time'],
  ['evening', 'evening_enabled', 'evening_time'],
] as const;

function checkInTimePatch(
  target: CheckInTimeTarget,
  time: string,
  preferences: CheckInPreferences,
): CheckInPreferencesPatch {
  switch (target) {
    case 'morning_time': return { morning_time: time };
    case 'afternoon_time': return { afternoon_time: time };
    case 'evening_time': return { evening_time: time };
    case 'quiet_hours_start': return { quiet_hours_start: time, quiet_hours_end: preferences.quiet_hours_end };
    case 'quiet_hours_end': return { quiet_hours_start: preferences.quiet_hours_start, quiet_hours_end: time };
  }
}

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

function SettingsCardHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  right?: ReactNode;
}) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const tileGradient = design.premium
    ? design.membership.cardIconTileGradient
    : design.card.iconTileGradient;
  const tileBackground = design.premium
    ? design.membership.cardIconTile
    : design.card.iconTile;
  const iconColor = design.premium ? design.membership.cardIcon : design.card.icon;

  return (
    <View style={styles.cardHeader}>
      <View
        style={[
          styles.cardIconTile,
          {
            width: design.premium ? 30 : 28,
            height: design.premium ? 30 : 28,
            borderRadius: design.premium ? 9.6 : 9,
            backgroundColor: tileBackground,
            borderColor: design.premium ? design.card.border : 'transparent',
            borderWidth: design.premium ? 1 : 0,
          },
        ]}>
        {tileGradient ? (
          <LinearGradient
            colors={tileGradient as unknown as readonly [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <Ionicons name={icon} size={design.premium ? 16 : 15} color={iconColor} />
      </View>
      <View style={styles.cardHeaderText}>
        <Text style={[styles.cardTitle, { color: design.card.title, fontSize: 12.7 * scale }]}>
          {title}
        </Text>
        <Text style={[styles.cardSubtitle, { color: design.card.muted, fontSize: 9.7 * scale }]}>
          {subtitle}
        </Text>
      </View>
      {right}
    </View>
  );
}

function AppearanceSegmented({
  value,
  onChange,
}: {
  value: AppearanceMode;
  onChange: (value: AppearanceMode) => void;
}) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const dark = design.scheme === 'dark';
  const trackBackground = design.premium
    ? dark ? design.card.background : '#f8eedc'
    : dark ? '#2c2321' : '#f5eddf';
  const activeGradient = design.premium ? design.membership.cardIconTileGradient : null;
  const activeText = design.premium ? design.membership.cardIcon : design.nav.activeText;
  const activeBorder = design.premium ? design.card.border : design.nav.activePill;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Appearance"
      style={[
        styles.segmentTrack,
        { backgroundColor: trackBackground, borderColor: design.card.border },
      ]}>
      {APPEARANCE_OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segmentOption,
              {
                backgroundColor: selected ? design.nav.activePill : 'transparent',
                borderColor: selected ? activeBorder : 'transparent',
                opacity: pressed && !selected ? 0.7 : 1,
              },
            ]}>
            {selected && activeGradient ? (
              <LinearGradient
                colors={activeGradient as unknown as readonly [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <Text
              numberOfLines={1}
              style={[
                styles.segmentLabel,
                {
                  color: selected ? activeText : design.card.muted,
                  fontFamily: selected ? fonts.semibold : fonts.medium,
                  fontSize: 9.2 * scale,
                },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function LanguagePill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const dark = design.scheme === 'dark';
  const unselectedBackground = design.premium
    ? dark ? design.card.background : '#f8eedc'
    : dark ? '#2c2321' : '#f5eddf';
  const unselectedText = design.premium
    ? dark ? '#eee2d3' : '#3b2d2d'
    : dark ? '#ede2d7' : '#3d3131';
  const selectedGradient = design.premium ? design.membership.cardIconTileGradient : null;
  const selectedText = design.premium
    ? design.membership.cardIcon
    : design.nav.activeText;
  const selectedBorder = design.premium ? design.card.border : design.nav.activePill;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.languagePill,
        {
          backgroundColor: selected ? design.nav.activePill : unselectedBackground,
          borderColor: selected ? selectedBorder : design.card.border,
          opacity: pressed ? 0.78 : 1,
        },
      ]}>
      {selected && selectedGradient ? (
        <LinearGradient
          colors={selectedGradient as unknown as readonly [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          styles.languagePillText,
          {
            color: selected ? selectedText : unselectedText,
            fontFamily: selected ? fonts.semibold : fonts.medium,
            fontSize: 8.9 * scale,
          },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

function CardLinkRow({
  title,
  subtitle,
  value,
  accessibilityLabel,
  onPress,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.cardLinkRow, pressed && { opacity: 0.7 }]}>
      <View style={styles.cardLinkText}>
        <Text style={[styles.cardLinkTitle, { color: design.card.title, fontSize: 11.8 * scale }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.cardLinkSubtitle, { color: design.card.muted, fontSize: 9.4 * scale }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text
          numberOfLines={1}
          style={[styles.cardLinkValue, { color: design.card.muted, fontSize: 10.2 * scale }]}>
          {value}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={15} color={design.card.muted} />
    </Pressable>
  );
}

function NavCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const design = useChatDesign();
  return (
    <CardSurface radius={design.premium ? 20 : 18} style={styles.navCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        onPress={onPress}
        style={({ pressed }) => [styles.navCardRow, pressed && { opacity: 0.72 }]}>
        <SettingsCardHeader icon={icon} title={title} subtitle={subtitle} />
        <Ionicons name="chevron-forward" size={16} color={design.card.muted} />
      </Pressable>
    </CardSurface>
  );
}

/**
 * Settings — approved cards and typography over real device preferences and
 * signed-in account controls. Richer controls live in sheets so the main
 * screen stays calm and aligned with the approved Figma frames.
 */
export default function SettingsScreen() {
  const router = useRouter();
  const design = useChatDesign();
  const colors = useColors();
  const type = useType();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { preferences, update, reset } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const checkIns = useCheckInPreferences(preferences.languageCode);
  const personality = usePersonalityPreferences();
  const {
    accountID,
    counts,
    enabled: memoryEnabled,
    status: memoryStatus,
    busy: memoryBusy,
    error: memoryError,
    reload,
    setEnabled,
  } = useMemory();

  const [session, setSession] = useState<AppSession | null>(null);
  const [entitlement, setEntitlement] = useState<ResponsePresentation | null>(null);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countryError, setCountryError] = useState('');
  const [accountCountry, setAccountCountry] = useState<string | null | undefined>(undefined);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [expandedTimeTarget, setExpandedTimeTarget] = useState<CheckInTimeTarget | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [membershipSheet, setMembershipSheet] = useState<'upgrade' | 'benefits' | null>(null);
  const [memoryConsentOpen, setMemoryConsentOpen] = useState(false);
  const [memoryConsentAccount, setMemoryConsentAccount] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [deviceControlsOpen, setDeviceControlsOpen] = useState(false);
  const [permissionSummary, setPermissionSummary] = useState<DevicePermissionSummary[]>([]);
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [storage, setStorage] = useState<DeviceStorageSummary | null>(null);
  const [storageBusy, setStorageBusy] = useState(false);
  const [deviceNotice, setDeviceNotice] = useState('');
  const hapticsSupported = supportsHaptics();
  const soundsSupported = supportsAppSounds();
  const deviceSettingsSupported = supportsOpenDeviceSettings();

  useEffect(() => {
    setMemoryConsentOpen(false);
    setMemoryConsentAccount(null);
  }, [accountID]);

  const refreshDeviceControls = useCallback(async () => {
    try {
      const [permissions, nextStorage] = await Promise.all([
        readPermissionSummary(),
        storageSummary(),
      ]);
      setPermissionSummary(permissions);
      setStorage(nextStorage);
    } catch {
      setDeviceNotice('Device information could not be refreshed.');
    }
  }, []);

  useEffect(() => {
    void refreshDeviceControls();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshDeviceControls();
    });
    return () => subscription.remove();
  }, [refreshDeviceControls]);

  useEffect(() => {
    void updateNotificationChannelPreferences({
      soundEnabled: preferences.appSoundEffectsEnabled,
      hapticsEnabled: preferences.hapticFeedbackEnabled,
    });
  }, [preferences.appSoundEffectsEnabled, preferences.hapticFeedbackEnabled]);

  useFocusEffect(useCallback(() => { void reload(); }, [reload]));

  useFocusEffect(
    useCallback(() => {
      let generation = 0;

      const load = async () => {
        const current = ++generation;
        setCountryError('');
        setAccountCountry(undefined);
        try {
          const activeSession = await readSession();
          if (current !== generation) return;
          setSession(activeSession);
          setEntitlement(sessionEntitlement(activeSession));
          if (!activeSession) {
            setAccountCountry(null);
            return;
          }

          try {
            const code = await syncAccountCountry(activeSession);
            if (current === generation) setAccountCountry(code || null);
          } catch (error) {
            if (current === generation) {
              setCountryError(error instanceof Error ? error.message : 'Your country could not sync.');
            }
          }

          try {
            const synced = await syncAccountEntitlement(activeSession);
            if (current === generation) setEntitlement(synced);
          } catch {
            if (current === generation) setEntitlement(sessionEntitlement(activeSession));
          }
        } catch (error) {
          if (current === generation) {
            setSession(null);
            setEntitlement(null);
            setCountryError(error instanceof Error ? error.message : 'Your account could not be loaded.');
          }
        }
      };

      void load();
      const unsubscribe = subscribeSession(() => {
        void readSession()
          .then((activeSession) => {
            if (generation === 0) return;
            setSession(activeSession);
            setEntitlement(sessionEntitlement(activeSession));
          })
          .catch(() => {
            setSession(null);
            setEntitlement(null);
          });
      });
      return () => {
        generation = 0;
        unsubscribe();
      };
    }, []),
  );

  const countryCode = accountCountry ?? (preferences.countryOwner ? null : preferences.countryCode);
  const country = findCountry(countryCode);
  const membership = entitlement ? normalizeEntitlement(entitlement) : 'standard';
  const premiumMember = membership === 'premium';
  const otherLanguageSelected = !FEATURED_LANGUAGE_CODES.includes(preferences.languageCode);
  const navSpace = NAV_HEIGHT + insets.bottom;
  const notificationPermission = permissionSummary.find((item) => item.key === 'notifications');

  const permissionStatusLabel = (item?: DevicePermissionSummary) => {
    if (!item) return 'Checking…';
    if (item.state === 'granted') return 'Allowed';
    if (item.state === 'denied') return 'Denied';
    if (item.state === 'unavailable') return 'Unavailable';
    return 'Permission required';
  };

  const devicePermissionTone = (state?: DevicePermissionSummary['state']) => {
    if (state === 'granted') return { color: design.card.icon, background: colors.successSoft };
    if (state === 'denied') return { color: design.error.text, background: design.error.background };
    return { color: design.card.muted, background: design.card.iconTile };
  };

  const handlePermissionRequest = async () => {
    setPermissionBusy(true);
    setDeviceNotice('');
    try {
      await requestPermission('notifications');
      await refreshDeviceControls();
    } finally {
      setPermissionBusy(false);
    }
  };

  const handleClearCache = async () => {
    setStorageBusy(true);
    setDeviceNotice('');
    try {
      const next = await clearTemporaryCache();
      setStorage(next);
      setDeviceNotice('Temporary cache cleared.');
    } finally {
      setStorageBusy(false);
    }
  };

  const handleOpenDeviceSettings = async () => {
    setDeviceNotice('');
    const opened = await openDeviceSettings();
    if (!opened) setDeviceNotice('Device settings are not available on this platform.');
  };

  const toggleHaptics = (value: boolean) => {
    update({ hapticFeedbackEnabled: value });
    if (value) {
      triggerHapticFeedback(true);
      setDeviceNotice('Haptic feedback enabled.');
    } else {
      setDeviceNotice('Haptic feedback disabled.');
    }
  };

  const toggleAppSounds = (value: boolean) => {
    update({ appSoundEffectsEnabled: value });
    if (value) {
      triggerAppSound(true);
      setDeviceNotice('App sound effects enabled.');
    } else {
      setDeviceNotice('App sound effects disabled.');
    }
  };

  const responseStyleOptions: { value: ResponsePresentation; label: string }[] = [
    { value: 'standard', label: t('settings.responseStyle.standard') },
    { value: 'premium', label: t('settings.responseStyle.premium') },
  ];

  const renderInlineTimeGrid = (target: CheckInTimeTarget) => {
    const selectedTime = checkIns.preferences?.[target];
    const activeGradient = design.premium ? design.membership.cardIconTileGradient : null;
    const activeText = design.premium ? design.membership.cardIcon : design.nav.activeText;
    return (
      <View
        style={[
          styles.timePanel,
          {
            backgroundColor: design.scheme === 'dark' ? design.card.background : '#f5eddf',
            borderColor: design.card.border,
          },
        ]}>
        <Text style={[styles.timePanelTitle, { color: design.card.title, fontSize: 10.4 * scale }]}>
          Choose a time
        </Text>
        <View style={styles.timeGrid}>
          {timeSlots().map((slot) => {
            const selected = slot === selectedTime;
            return (
              <Pressable
                key={slot}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={formatTimeLabel(slot)}
                disabled={checkIns.saving}
                onPress={() => {
                  if (checkIns.preferences) {
                    void checkIns.update(checkInTimePatch(target, slot, checkIns.preferences));
                  }
                  setExpandedTimeTarget(null);
                }}
                style={({ pressed }) => [
                  styles.timeChip,
                  {
                    backgroundColor: selected ? design.nav.activePill : design.card.background,
                    borderColor: selected ? (design.premium ? design.card.border : design.nav.activePill) : design.card.border,
                    opacity: checkIns.saving ? 0.55 : pressed ? 0.8 : 1,
                  },
                ]}>
                {selected && activeGradient ? (
                  <LinearGradient
                    colors={activeGradient as unknown as readonly [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <Text
                  style={[
                    styles.timeChipText,
                    {
                      color: selected ? activeText : design.card.title,
                      fontSize: 10.1 * scale,
                    },
                  ]}>
                  {formatTimeLabel(slot)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View testID="settings-screen" style={[styles.root, { backgroundColor: design.background }]}>
      <ChatBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.column, { maxWidth: COLUMN_WIDTH }]}>
          <AppHeader
            title="Settings"
            subtitle={design.premium ? 'Tailored to your world' : 'Make PADI feel like home'}
            rightAction="star"
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: navSpace + 26 }]}>
            {/* Membership banner */}
            <LinearGradient
              colors={design.membership.bannerGradient as unknown as readonly [string, string, string]}
              locations={[0, 0.55, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.membershipBanner,
                premiumMember && styles.premiumMembershipBanner,
                { borderColor: design.membership.bannerBorder },
              ]}>
              <RadialGlow
                color={design.membership.bannerHalo}
                opacity={0.24}
                size={168}
                style={{ right: -48, top: -48 }}
              />
              {premiumMember ? (
                <>
                  <View style={styles.membershipBannerRow}>
                    <View
                      style={[
                        styles.membershipBannerIcon,
                        {
                          backgroundColor: design.membership.bannerButtonBackground,
                          borderColor: design.membership.bannerBorder,
                        },
                      ]}>
                      <MaterialCommunityIcons
                        name="crown-outline"
                        size={21}
                        color={design.membership.bannerButtonText}
                      />
                    </View>
                    <View style={styles.membershipBannerText}>
                      <View style={styles.membershipTitleRow}>
                        <Text
                          style={[
                            styles.membershipBannerTitle,
                            {
                              color: design.membership.bannerTitle,
                              fontFamily: fonts.heading,
                              fontSize: 14.5 * scale,
                            },
                          ]}>
                          PADI Premium
                        </Text>
                        <View
                          style={[
                            styles.activeBadge,
                            { backgroundColor: design.membership.bannerGold },
                          ]}>
                          <Text
                            style={[
                              styles.activeBadgeText,
                              {
                                color: design.membership.bannerButtonText,
                                fontSize: 8.1 * scale,
                              },
                            ]}>
                            ACTIVE
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.membershipBannerDetails,
                          { color: design.membership.bannerDetails, fontSize: 9.6 * scale },
                        ]}>
                        Active on this account · Refined replies
                      </Text>
                      <Text
                        style={[
                          styles.membershipBannerDescription,
                          { color: design.membership.bannerTitle, fontSize: 9.1 * scale },
                        ]}>
                        Private by design
                      </Text>
                    </View>
                  </View>
                  <View style={styles.membershipBannerActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Open your profile"
                      onPress={() => router.push('/(tabs)/profile' as never)}
                      style={({ pressed }) => [
                        styles.bannerAction,
                        {
                          backgroundColor: design.membership.bannerButtonBackground,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.bannerActionText,
                          {
                            color: design.membership.bannerButtonText,
                            fontSize: 9.1 * scale,
                          },
                        ]}>
                        Account
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="View PADI Premium benefits"
                      onPress={() => setMembershipSheet('benefits')}
                      style={({ pressed }) => [
                        styles.bannerAction,
                        {
                          backgroundColor: design.membership.bannerButtonBackground,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.bannerActionText,
                          {
                            color: design.membership.bannerButtonText,
                            fontSize: 9.1 * scale,
                          },
                        ]}>
                        Benefits
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : (
                <View style={styles.membershipBannerRow}>
                  <View
                    style={[
                      styles.membershipBannerIcon,
                      {
                        backgroundColor: design.membership.bannerButtonBackground,
                        borderColor: design.membership.bannerBorder,
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name="crown-outline"
                      size={20}
                      color={design.membership.bannerButtonText}
                    />
                  </View>
                  <View style={styles.membershipBannerText}>
                    <Text
                      style={[
                        styles.membershipBannerTitle,
                        {
                          color: design.membership.bannerTitle,
                          fontFamily: fonts.semibold,
                          fontSize: 13.6 * scale,
                        },
                      ]}>
                      PADI Premium
                    </Text>
                    <Text
                      style={[
                        styles.membershipBannerDetails,
                        {
                          color: design.membership.bannerDetails,
                          fontSize: 9.4 * scale,
                          lineHeight: 13.5 * scale,
                        },
                      ]}>
                      Standard plan · Explore refined replies
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Explore PADI Premium"
                    onPress={() => setMembershipSheet('upgrade')}
                    style={({ pressed }) => [
                      styles.exploreButton,
                      {
                        backgroundColor: design.membership.bannerButtonBackground,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.bannerActionText,
                        {
                          color: design.membership.bannerButtonText,
                          fontSize: 10.1 * scale,
                        },
                      ]}>
                      Explore
                    </Text>
                  </Pressable>
                </View>
              )}
            </LinearGradient>

            {/* Appearance */}
            <CardSurface radius={design.premium ? 20 : 18} style={styles.settingsCard}>
              <SettingsCardHeader
                icon="sunny-outline"
                title="Appearance"
                subtitle="Light, dark or follow your device"
              />
              <AppearanceSegmented
                value={preferences.appearance}
                onChange={(value) => update({ appearance: value })}
              />
              <View style={[styles.divider, { backgroundColor: design.card.border }]} />
              <CardLinkRow
                title={t('settings.responseStyle')}
                value={preferences.responsePresentation === 'premium'
                  ? t('settings.responseStyle.premium')
                  : t('settings.responseStyle.standard')}
                accessibilityLabel={`${t('settings.responseStyle')}. ${preferences.responsePresentation === 'premium' ? t('settings.responseStyle.premium') : t('settings.responseStyle.standard')}`}
                onPress={() => setPresentationOpen(true)}
              />
              <View style={[styles.divider, { backgroundColor: design.card.border }]} />
              <CardLinkRow
                title={t('settings.accessibility')}
                value={`Text size ${Math.round(preferences.textScale * 100)}%`}
                accessibilityLabel={`${t('settings.accessibility')}. Text size ${Math.round(preferences.textScale * 100)} percent`}
                onPress={() => setAccessibilityOpen(true)}
              />
            </CardSurface>

            {/* Language and country */}
            <CardSurface radius={design.premium ? 20 : 18} style={styles.settingsCard}>
              <SettingsCardHeader
                icon="language-outline"
                title="Language"
                subtitle="Choose how PADI speaks with you"
              />
              <View style={styles.languagePills}>
                {FEATURED_LANGUAGE_CODES.map((code) => {
                  const language = LANGUAGES.find((item) => item.code === code);
                  if (!language) return null;
                  return (
                    <LanguagePill
                      key={code}
                      label={language.label}
                      selected={preferences.languageCode === code}
                      onPress={() => update({ languageCode: code })}
                    />
                  );
                })}
                <LanguagePill
                  label="Other languages"
                  selected={otherLanguageSelected}
                  onPress={() => setLanguageOpen(true)}
                />
              </View>
              {otherLanguageSelected ? (
                <Text style={[styles.currentLanguage, { color: design.card.muted, fontSize: 9.4 * scale }]}>
                  Current: {languageLabel(preferences.languageCode)}
                </Text>
              ) : null}
              <View style={[styles.divider, { backgroundColor: design.card.border }]} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Country. ${country ? country.name : 'Not set'}`}
                onPress={() => setCountryOpen(true)}
                style={({ pressed }) => [styles.countryRow, pressed && { opacity: 0.7 }]}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={design.premium ? design.membership.cardIcon : design.card.icon}
                />
                <View style={styles.countryText}>
                  <Text style={[styles.countryTitle, { color: design.card.title, fontSize: 11.8 * scale }]}>
                    Country
                  </Text>
                  <Text style={[styles.countrySubtitle, { color: design.card.muted, fontSize: 9.4 * scale }]}>
                    Used for time, dates and local context.
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.countryValue, { color: design.card.muted, fontSize: 10.2 * scale }]}>
                  {country ? `${country.flag} ${country.name}` : 'Not set'}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={design.card.muted} />
              </Pressable>
              {countryError ? (
                <Text
                  accessibilityRole="alert"
                  style={[styles.inlineError, { color: design.error.text, fontSize: 10 * scale }]}>
                  {countryError}
                </Text>
              ) : null}
            </CardSurface>

            {/* Notifications */}
            <CardSurface radius={design.premium ? 20 : 18} style={styles.settingsCard}>
              <View style={styles.switchHeaderRow}>
                <SettingsCardHeader
                  icon="notifications-outline"
                  title="Notifications"
                  subtitle="Preferences & reminders · Quiet hours"
                />
                <Switch
                  accessibilityLabel="Notifications"
                  value={preferences.notificationsEnabled}
                  onValueChange={(value) => update({ notificationsEnabled: value })}
                  trackColor={{ false: design.card.border, true: design.nav.activePill }}
                  thumbColor={design.premium ? design.membership.cardIcon : '#fff9ee'}
                />
              </View>
              <View style={[styles.divider, { backgroundColor: design.card.border }]} />
              <CardLinkRow
                title={t('settings.checkIn')}
                subtitle={t('settings.checkIn.hint')}
                value={checkIns.status === 'error' ? 'Check settings' : undefined}
                accessibilityLabel="Manage PADI check-ins"
                onPress={() => {
                  setExpandedTimeTarget(null);
                  setNotificationsOpen(true);
                }}
              />
              {checkIns.status === 'error' ? (
                <Text
                  accessibilityRole="alert"
                  style={[styles.inlineError, { color: design.error.text, fontSize: 10 * scale }]}>
                  {checkIns.error ?? 'Check-in preferences could not load.'}
                </Text>
              ) : null}
            </CardSurface>

            {/* Device & App Controls */}
            <CardSurface radius={design.premium ? 20 : 18} style={styles.settingsCard}>
              <SettingsCardHeader
                icon="phone-portrait-outline"
                title="Device & App Controls"
                subtitle="Feedback, permissions, storage & system preferences"
              />
              {hapticsSupported ? (
                <View style={styles.deviceControlRow}>
                  <View
                    style={[
                      styles.deviceControlIcon,
                      { backgroundColor: design.card.iconTile, borderColor: design.card.border },
                    ]}>
                    <Ionicons name="phone-portrait-outline" size={15} color={design.card.icon} />
                  </View>
                  <View style={styles.deviceControlText}>
                    <Text style={[styles.deviceControlTitle, { color: design.card.title, fontSize: 11.6 * scale }]}>
                      Haptic feedback
                    </Text>
                    <Text style={[styles.deviceControlSubtitle, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                      Gentle touch responses for key actions
                    </Text>
                  </View>
                  <View style={styles.deviceControlSwitch}>
                    <Switch
                      accessibilityLabel="Haptic feedback"
                      accessibilityHint="Turns gentle touch feedback on or off"
                      value={preferences.hapticFeedbackEnabled}
                      onValueChange={toggleHaptics}
                      trackColor={{ false: design.card.border, true: design.nav.activePill }}
                      thumbColor={design.premium ? design.membership.cardIcon : '#fff9ee'}
                    />
                  </View>
                </View>
              ) : null}
              {soundsSupported ? (
                <View style={styles.deviceControlRow}>
                  <View
                    style={[
                      styles.deviceControlIcon,
                      { backgroundColor: design.card.iconTile, borderColor: design.card.border },
                    ]}>
                    <Ionicons name="volume-medium-outline" size={15} color={design.card.icon} />
                  </View>
                  <View style={styles.deviceControlText}>
                    <Text style={[styles.deviceControlTitle, { color: design.card.title, fontSize: 11.6 * scale }]}>
                      App sound effects
                    </Text>
                    <Text style={[styles.deviceControlSubtitle, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                      Soft feedback when you confirm actions
                    </Text>
                  </View>
                  <View style={styles.deviceControlSwitch}>
                    <Switch
                      accessibilityLabel="App sound effects"
                      accessibilityHint="Turns PADI sound feedback on or off"
                      value={preferences.appSoundEffectsEnabled}
                      onValueChange={toggleAppSounds}
                      trackColor={{ false: design.card.border, true: design.nav.activePill }}
                      thumbColor={design.premium ? design.membership.cardIcon : '#fff9ee'}
                    />
                  </View>
                </View>
              ) : null}
              {notificationPermission ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`App notification permissions. ${permissionStatusLabel(notificationPermission)}`}
                  onPress={() => setDeviceControlsOpen(true)}
                  style={({ pressed }) => [styles.deviceControlRow, pressed && { opacity: 0.72 }]}>
                  <View
                    style={[
                      styles.deviceControlIcon,
                      { backgroundColor: design.card.iconTile, borderColor: design.card.border },
                    ]}>
                    <Ionicons name="notifications-outline" size={15} color={design.card.icon} />
                  </View>
                  <View style={styles.deviceControlText}>
                    <Text style={[styles.deviceControlTitle, { color: design.card.title, fontSize: 11.6 * scale }]}>
                      App notification permissions
                    </Text>
                    <Text style={[styles.deviceControlSubtitle, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                      {notificationPermission.detail}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.deviceStatusPill,
                      { backgroundColor: devicePermissionTone(notificationPermission.state).background },
                    ]}>
                    <Text
                      style={[
                        styles.deviceStatusText,
                        { color: devicePermissionTone(notificationPermission.state).color, fontSize: 8.2 * scale },
                      ]}>
                      {permissionStatusLabel(notificationPermission)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={15} color={design.card.muted} />
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`App storage and cache. ${storage ? `${storage.usageLabel} used` : 'Checking'}`}
                onPress={() => setDeviceControlsOpen(true)}
                style={({ pressed }) => [styles.deviceControlRow, pressed && { opacity: 0.72 }]}>
                <View
                  style={[
                    styles.deviceControlIcon,
                    { backgroundColor: design.card.iconTile, borderColor: design.card.border },
                  ]}>
                  <Ionicons name="server-outline" size={15} color={design.card.icon} />
                </View>
                <View style={styles.deviceControlText}>
                  <Text style={[styles.deviceControlTitle, { color: design.card.title, fontSize: 11.6 * scale }]}>
                    App storage & cache
                  </Text>
                  <Text style={[styles.deviceControlSubtitle, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                    {storage ? `${storage.usageLabel} used` : 'Calculating storage…'}
                  </Text>
                </View>
                <View style={styles.deviceStorageValue}>
                  <Text style={[styles.deviceStorageText, { color: design.card.title, fontSize: 10.6 * scale }]}>
                    {storage ? storage.usageLabel : '…'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={15} color={design.card.muted} />
              </Pressable>
              {deviceSettingsSupported ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open Device Settings"
                  onPress={() => void handleOpenDeviceSettings()}
                  style={({ pressed }) => [styles.deviceControlRow, pressed && { opacity: 0.72 }]}>
                  <View
                    style={[
                      styles.deviceControlIcon,
                      { backgroundColor: design.card.iconTile, borderColor: design.card.border },
                    ]}>
                    <Ionicons name="settings-outline" size={15} color={design.card.icon} />
                  </View>
                  <View style={styles.deviceControlText}>
                    <Text style={[styles.deviceControlTitle, { color: design.card.title, fontSize: 11.6 * scale }]}>
                      Open Device Settings
                    </Text>
                    <Text style={[styles.deviceControlSubtitle, { color: design.card.muted, fontSize: 9.2 * scale }]}>
                      Manage OS permissions and system options
                    </Text>
                  </View>
                  <Ionicons name="open-outline" size={15} color={design.card.muted} />
                </Pressable>
              ) : null}
              <View style={[styles.divider, { backgroundColor: design.card.border }]} />
              <CardLinkRow
                title="App controls & permissions"
                subtitle="Review device access, storage and system preferences"
                value={notificationsSummary(permissionSummary)}
                accessibilityLabel="Open Device and App Controls"
                onPress={() => setDeviceControlsOpen(true)}
              />
              {deviceNotice ? (
                <Text
                  accessibilityRole="alert"
                  style={[styles.deviceNotice, { color: design.card.muted, fontSize: 9.4 * scale }]}>
                  {deviceNotice}
                </Text>
              ) : null}
            </CardSurface>

            {/* Privacy & Security */}
            <NavCard
              icon="shield-checkmark-outline"
              title="Privacy & Security"
              subtitle="Account security · Privacy controls · Memory preferences & management"
              onPress={() => setPrivacyOpen(true)}
            />

            {/* About PADI */}
            <NavCard
              icon="help-circle-outline"
              title="About PADI"
              subtitle="App information · Terms & Privacy Policy · Help & Support"
              onPress={() => setAboutOpen(true)}
            />

            <Text style={[styles.footer, { color: design.card.muted, fontSize: 9 * scale }]}>
              PADI v1.0 · Built with care in Nigeria
            </Text>
          </ScrollView>
        </View>
      </SafeAreaView>
      <BottomNav />

      {/* Language sheet */}
      <Sheet
        visible={languageOpen}
        title={t('settings.language')}
        subtitle={t('settings.language.hint')}
        onClose={() => setLanguageOpen(false)}
        scroll={false}>
        <View style={styles.pickerSheet}>
          <LanguagePicker
            selectedCode={preferences.languageCode}
            onSelect={(language) => {
              update({ languageCode: language.code });
              setLanguageOpen(false);
            }}
            featuredLabel={t('onboarding.language.featured')}
            othersLabel={t('onboarding.language.others')}
          />
        </View>
      </Sheet>

      {/* Country sheet */}
      <Sheet
        visible={countryOpen}
        title="Country"
        subtitle="Used for time, dates and local context."
        onClose={() => setCountryOpen(false)}
        scroll={false}>
        <View style={styles.pickerSheet}>
          {!!countryError && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {countryError}
            </Text>
          )}
          <CountryPicker
            selectedCode={countryCode}
            onSelect={async (selected) => {
              setCountryError('');
              try {
                const saved = await selectAccountCountry(selected.code);
                setAccountCountry(saved ?? null);
                setCountryOpen(false);
              } catch (error) {
                setCountryError(error instanceof Error ? error.message : 'Your country could not sync.');
              }
            }}
            searchPlaceholder={t('onboarding.country.search')}
          />
        </View>
      </Sheet>

      {/* PADI response style sheet */}
      <Sheet
        visible={presentationOpen}
        title={t('settings.responseStyle')}
        subtitle={t('settings.responseStyle.hint')}
        onClose={() => setPresentationOpen(false)}
        scroll={false}>
        <View style={styles.sheetStack}>
          <SegmentedControl
            options={responseStyleOptions}
            value={preferences.responsePresentation}
            onChange={(value) => update({ responsePresentation: value })}
            accessibilityLabel={t('settings.responseStyle')}
          />
          <Text style={[styles.sheetHint, { color: colors.muted, fontSize: type.caption }]}>
            {preferences.responsePresentation === 'premium'
              ? 'Premium uses refined response cards and burgundy-and-gold accents. Short everyday replies stay conversational.'
              : 'Standard keeps replies in a clean, warm bubble without response cards.'}
          </Text>
        </View>
      </Sheet>

      {/* Accessibility sheet */}
      <Sheet
        visible={accessibilityOpen}
        title={t('settings.accessibility')}
        subtitle="Text size, contrast and motion"
        onClose={() => setAccessibilityOpen(false)}>
        <SettingsGroup>
          <View style={styles.textSizeRow}>
            <View style={styles.textSizeHeader}>
              <View style={[styles.iconChip, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="resize-outline" size={18} color={colors.primary} />
              </View>
              <Text style={[styles.textSizeLabel, { color: colors.text, fontSize: type.body }]}>
                {t('settings.accessibility.textSize')}
              </Text>
              <Text style={[styles.textSizeValue, { color: colors.muted, fontSize: type.caption }]}>
                {Math.round(preferences.textScale * 100)}%
              </Text>
            </View>
            <View style={styles.textSizeButtons}>
              {[
                { label: 'A', scale: 0.9, size: 13 },
                { label: 'A', scale: 1, size: 16 },
                { label: 'A', scale: 1.15, size: 19 },
                { label: 'A', scale: 1.3, size: 22 },
              ].map((option) => {
                const selected = Math.abs(preferences.textScale - option.scale) < 0.01;
                return (
                  <Pressable
                    key={option.scale}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Text size ${Math.round(option.scale * 100)} percent`}
                    onPress={() => update({ textScale: option.scale })}
                    style={({ pressed }) => [
                      styles.textSizeButton,
                      {
                        backgroundColor: selected ? colors.primary : colors.cardMuted,
                        borderColor: selected ? colors.primary : colors.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}>
                    <Text
                      style={{
                        color: selected ? colors.onPrimary : colors.textSecondary,
                        fontSize: option.size,
                        fontFamily: fonts.semibold,
                      }}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <SwitchRow
            icon="eye-outline"
            title={t('settings.accessibility.highContrast')}
            subtitle={t('settings.accessibility.highContrast.hint')}
            value={preferences.highContrast}
            onValueChange={(value) => update({ highContrast: value })}
          />
          <SwitchRow
            icon="pause-circle-outline"
            title={t('settings.accessibility.reduceMotion')}
            subtitle={t('settings.accessibility.reduceMotion.hint')}
            value={preferences.reduceMotion}
            onValueChange={(value) => update({ reduceMotion: value })}
          />
        </SettingsGroup>
      </Sheet>

      {/* Check-ins and quiet hours sheet */}
      <Sheet
        visible={notificationsOpen}
        title={t('settings.notifications')}
        subtitle="Choose when PADI may send a gentle local check-in."
        onClose={() => {
          setExpandedTimeTarget(null);
          setNotificationsOpen(false);
        }}>
        {checkIns.status === 'ready' && checkIns.preferences ? (
          <>
            {CHECK_IN_SLOTS.map(([slot, enabledKey, timeKey]) => (
              <SettingsGroup key={slot}>
                <SwitchRow
                  icon={slot === 'morning' ? 'sunny-outline' : slot === 'afternoon' ? 'partly-sunny-outline' : 'moon-outline'}
                  title={t(`settings.checkIn.${slot}`)}
                  value={checkIns.preferences![enabledKey]}
                  disabled={checkIns.saving}
                  onValueChange={(value) => { void checkIns.update({ [enabledKey]: value }); }}
                />
                <SettingRow
                  icon="time-outline"
                  title={t('settings.checkIn.time')}
                  subtitle={t(`settings.checkIn.${slot}`)}
                  value={formatTimeLabel(checkIns.preferences![timeKey])}
                  disabled={checkIns.saving}
                  onPress={() => setExpandedTimeTarget((current) => current === timeKey ? null : timeKey)}
                />
                {expandedTimeTarget === timeKey ? renderInlineTimeGrid(timeKey) : null}
              </SettingsGroup>
            ))}

            <SettingsGroup>
              <SwitchRow
                icon="moon-outline"
                title={t('settings.checkIn.quietHours')}
                subtitle={t('settings.checkIn.quietHours.hint')}
                value={checkIns.preferences.quiet_hours_enabled}
                disabled={checkIns.saving}
                onValueChange={(quiet_hours_enabled) => {
                  void checkIns.update({
                    quiet_hours_enabled,
                    quiet_hours_start: checkIns.preferences!.quiet_hours_start,
                    quiet_hours_end: checkIns.preferences!.quiet_hours_end,
                  });
                }}
              />
              {checkIns.preferences.quiet_hours_enabled ? (
                <>
                  <SettingRow
                    icon="time-outline"
                    title={t('settings.checkIn.quietHours.start')}
                    value={formatTimeLabel(checkIns.preferences.quiet_hours_start)}
                    disabled={checkIns.saving}
                    onPress={() => setExpandedTimeTarget((current) => current === 'quiet_hours_start' ? null : 'quiet_hours_start')}
                  />
                  {expandedTimeTarget === 'quiet_hours_start' ? renderInlineTimeGrid('quiet_hours_start') : null}
                  <SettingRow
                    icon="time-outline"
                    title={t('settings.checkIn.quietHours.end')}
                    value={formatTimeLabel(checkIns.preferences.quiet_hours_end)}
                    disabled={checkIns.saving}
                    onPress={() => setExpandedTimeTarget((current) => current === 'quiet_hours_end' ? null : 'quiet_hours_end')}
                  />
                  {expandedTimeTarget === 'quiet_hours_end' ? renderInlineTimeGrid('quiet_hours_end') : null}
                </>
              ) : null}
              <Text style={[styles.sheetMeta, { color: colors.muted, fontSize: type.caption }]}>
                {t('settings.checkIn.localTime')}: {checkIns.preferences.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'}
              </Text>
            </SettingsGroup>

            {checkIns.error ? (
              <Text accessibilityRole="alert" style={[styles.sheetAlert, { color: colors.danger, fontSize: type.caption }]}>
                {checkIns.error}
              </Text>
            ) : null}
            {checkIns.quietHoursWarning ? (
              <Text accessibilityRole="alert" style={[styles.sheetAlert, { color: colors.muted, fontSize: type.caption }]}>
                {checkIns.quietHoursWarning}
              </Text>
            ) : null}
            {checkIns.deliveryWarning ? (
              <Text accessibilityRole="alert" style={[styles.sheetAlert, { color: colors.warning, fontSize: type.caption }]}>
                {checkIns.deliveryWarning}
              </Text>
            ) : null}
          </>
        ) : checkIns.status === 'loading' ? (
          <Text style={[styles.sheetHint, { color: colors.muted, fontSize: type.caption }]}>
            {t('common.loading')}
          </Text>
        ) : (
          <Text
            accessibilityRole="alert"
            style={[styles.sheetAlert, { color: checkIns.status === 'error' ? colors.danger : colors.muted, fontSize: type.caption }]}>
            {checkIns.error ?? t('settings.checkIn.signIn')}
          </Text>
        )}
      </Sheet>

      {/* Privacy & Security sheet */}
      <Sheet
        visible={privacyOpen}
        title="Privacy & Security"
        subtitle="Account security · Privacy controls · Memory preferences & management"
        onClose={() => setPrivacyOpen(false)}>
        <Text style={[styles.sheetSectionLabel, { color: colors.muted, fontSize: type.micro }]}>
          MEMORY
        </Text>
        {memoryError ? (
          <Text accessibilityRole="alert" style={[styles.sheetAlert, { color: colors.danger, fontSize: type.caption }]}>
            {memoryError}
          </Text>
        ) : null}
        <SettingsGroup>
          <SwitchRow
            icon="sparkles-outline"
            title="Let PADI remember with permission"
            subtitle={memoryStatus === 'unauthorized'
              ? 'Sign in to manage your account memory.'
              : 'Only explicitly approved facts are stored in your account.'}
            value={memoryEnabled}
            disabled={memoryBusy || memoryStatus !== 'ready'}
            onValueChange={(value) => {
              if (value) {
                setPrivacyOpen(false);
                setMemoryConsentAccount(accountID);
                setMemoryConsentOpen(true);
              } else {
                void setEnabled(false);
              }
            }}
            accent
          />
          <SettingRow
            icon="albums-outline"
            title="Review remembered information"
            subtitle={`${counts.active} in use · ${counts.paused} paused`}
            onPress={() => {
              setPrivacyOpen(false);
              router.push('/memory');
            }}
          />
        </SettingsGroup>

        <Text style={[styles.sheetSectionLabel, { color: colors.muted, fontSize: type.micro }]}>
          HOW PADI TALKS
        </Text>
        <SettingsGroup>
          {personality.status === 'ready' && personality.preferences ? (
            <>
              <View style={styles.personalityControl}>
                <Text style={[styles.personalityLabel, { color: colors.text, fontSize: type.body }]}>
                  {t('settings.personality.humour')}
                </Text>
                <SegmentedControl
                  accessibilityLabel={t('settings.personality.humour')}
                  value={personality.preferences.humour}
                  options={[
                    { value: 'off', label: t('settings.personality.humour.off') },
                    { value: 'subtle', label: t('settings.personality.humour.subtle') },
                    { value: 'occasional', label: t('settings.personality.humour.occasional') },
                    { value: 'frequent', label: t('settings.personality.humour.frequent') },
                  ]}
                  disabled={personality.saving}
                  onChange={(humour) => { void personality.update({ humour }); }}
                />
              </View>
              <View style={styles.personalityControl}>
                <Text style={[styles.personalityLabel, { color: colors.text, fontSize: type.body }]}>
                  {t('settings.personality.tone')}
                </Text>
                <SegmentedControl
                  accessibilityLabel={t('settings.personality.tone')}
                  value={personality.preferences.tone}
                  options={[
                    { value: 'adaptive', label: t('settings.personality.tone.adaptive') },
                    { value: 'playful', label: t('settings.personality.tone.playful') },
                    { value: 'gentle', label: t('settings.personality.tone.gentle') },
                    { value: 'direct', label: t('settings.personality.tone.direct') },
                    { value: 'serious', label: t('settings.personality.tone.serious') },
                  ]}
                  disabled={personality.saving}
                  onChange={(tone) => { void personality.update({ tone }); }}
                />
              </View>
              <SwitchRow
                icon="sparkles-outline"
                title={t('settings.personality.learn')}
                subtitle={t('settings.personality.learn.hint')}
                value={personality.preferences.learn_from_feedback}
                disabled={personality.saving}
                onValueChange={(learn_from_feedback) => { void personality.update({ learn_from_feedback }); }}
              />
            </>
          ) : personality.status === 'loading' ? (
            <Text style={[styles.sheetHint, { color: colors.muted, fontSize: type.caption }]}>
              {t('common.loading')}
            </Text>
          ) : (
            <Text
              accessibilityRole={personality.status === 'error' ? 'alert' : undefined}
              style={[styles.sheetHint, { color: personality.status === 'error' ? colors.danger : colors.muted, fontSize: type.caption }]}>
              {personality.error ?? 'Sign in to manage your conversation style.'}
            </Text>
          )}
          {personality.error && personality.status === 'ready' ? (
            <Text accessibilityRole="alert" style={[styles.sheetAlert, { color: colors.danger, fontSize: type.caption }]}>
              {personality.error}
            </Text>
          ) : null}
        </SettingsGroup>

        <PasswordSettings />

        <Text style={[styles.sheetSectionLabel, { color: colors.muted, fontSize: type.micro }]}>
          LOCAL CONTEXT & DEVICE
        </Text>
        <SettingsGroup>
          <SettingRow
            icon="partly-sunny-outline"
            title="Check local weather"
            subtitle="View current conditions for your area."
            onPress={() => {
              setPrivacyOpen(false);
              router.push('/weather');
            }}
          />
          <SettingRow
            icon="phone-portrait-outline"
            title="Manage device permissions"
            subtitle={preferences.deviceActionsEnabled
              ? 'Device actions are enabled with category controls.'
              : 'Device actions are off.'}
            value={preferences.deviceActionsEnabled ? 'Enabled' : 'Off'}
            onPress={() => {
              setPrivacyOpen(false);
              router.push('/device-actions');
            }}
            accent
          />
        </SettingsGroup>
      </Sheet>

      {/* About sheet */}
      <Sheet
        visible={aboutOpen}
        title="About PADI"
        subtitle="App information and support"
        onClose={() => setAboutOpen(false)}
        scroll={false}>
        <View style={styles.aboutSheet}>
          <Text style={[styles.aboutBody, { color: colors.textSecondary, fontSize: type.bodySmall }]}>
            {t('settings.about.body')}
          </Text>
          <Text style={[styles.aboutVersion, { color: colors.muted, fontSize: type.micro }]}>
            PADI v1.0 · Built with care in Nigeria
          </Text>
          <Button
            title="Visit PADI welcome page"
            variant="secondary"
            icon="home-outline"
            onPress={() => {
              setAboutOpen(false);
              router.push('/onboarding/welcome');
            }}
          />
          <Button
            title={t('settings.reset')}
            variant="ghost"
            icon="refresh-outline"
            onPress={() => {
              setAboutOpen(false);
              setResetOpen(true);
            }}
          />
          <Text style={[styles.resetHint, { color: colors.muted, fontSize: type.micro }]}>
            {t('settings.reset.hint')}
          </Text>
        </View>
      </Sheet>

      {/* Membership info sheet */}
      <Sheet
        visible={membershipSheet !== null}
        title={membershipSheet === 'benefits' ? 'PADI Premium' : 'Explore PADI Premium'}
        subtitle={membershipSheet === 'benefits' ? 'Included with your account' : 'A more refined PADI experience'}
        onClose={() => setMembershipSheet(null)}
        scroll={false}
        footer={<Button title="Close" variant="secondary" onPress={() => setMembershipSheet(null)} />}>
        <View style={styles.infoSheetBody}>
          {membershipSheet === 'benefits' ? (
            <>
              {[
                'Refined response cards for structured answers',
                'Rich burgundy and gold presentation',
                'Modern Luxury typography and generous spacing',
                'The same warm, funny, emotionally aware PADI',
              ].map((benefit) => (
                <View key={benefit} style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={17} color={design.identityPill.star} />
                  <Text style={[styles.infoText, { color: colors.text, fontSize: type.bodySmall }]}>
                    {benefit}
                  </Text>
                </View>
              ))}
            </>
          ) : (
            <>
              <Text style={[styles.infoText, { color: colors.text, fontSize: type.bodySmall }]}>
                Your account is on the Standard plan. PADI Premium adds refined response cards and a rich burgundy-and-gold presentation while keeping PADI’s warm personality.
              </Text>
              <Text style={[styles.infoText, { color: colors.muted, fontSize: type.caption }]}>
                Self-serve upgrades are not available in the app yet. Your account plan is managed by PADI.
              </Text>
            </>
          )}
        </View>
      </Sheet>

      <MemoryConsentDialog
        visible={memoryConsentOpen}
        accountID={memoryConsentAccount}
        onClose={() => setMemoryConsentOpen(false)}
      />
      <ConfirmDialog
        visible={resetOpen}
        title={t('settings.reset')}
        message={t('settings.reset.hint')}
        confirmTitle={t('common.delete')}
        cancelTitle={t('common.cancel')}
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          reset();
          setResetOpen(false);
          router.replace('/onboarding/welcome');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  content: { paddingHorizontal: spacing.base, paddingTop: 14, gap: 10 },
  surface: { borderWidth: 1, overflow: 'hidden' },

  membershipBanner: {
    minHeight: 88,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    padding: 14,
    justifyContent: 'center',
  },
  premiumMembershipBanner: { minHeight: 106, borderRadius: 22 },
  membershipBannerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  membershipBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  membershipBannerText: { flex: 1, minWidth: 0, gap: 2 },
  membershipTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  membershipBannerTitle: { letterSpacing: -0.1 },
  membershipBannerDetails: { fontFamily: fonts.regular },
  membershipBannerDescription: { fontFamily: fonts.regular },
  membershipBannerActions: { flexDirection: 'row', gap: 8, marginTop: 10, marginLeft: 48 },
  bannerAction: {
    minHeight: 28,
    minWidth: 78,
    borderRadius: 9,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerActionText: { fontFamily: fonts.semibold },
  exploreButton: {
    height: 30,
    minWidth: 64,
    borderRadius: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadge: {
    height: 19,
    borderRadius: 7,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadgeText: { fontFamily: fonts.bold, letterSpacing: 0.65 },

  settingsCard: { padding: 14, gap: 10 },
  navCard: { minHeight: 76 },
  navCardRow: {
    minHeight: 74,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  cardIconTile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cardHeaderText: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { fontFamily: fonts.semibold },
  cardSubtitle: { fontFamily: fonts.regular, lineHeight: 14 },
  switchHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  divider: { height: StyleSheet.hairlineWidth },

  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
    height: 32,
  },
  segmentOption: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 4,
  },
  segmentLabel: { letterSpacing: 0.05 },

  cardLinkRow: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardLinkText: { flex: 1, minWidth: 0, gap: 1 },
  cardLinkTitle: { fontFamily: fonts.semibold },
  cardLinkSubtitle: { fontFamily: fonts.regular, lineHeight: 13 },
  cardLinkValue: { fontFamily: fonts.medium, maxWidth: 130, textAlign: 'right' },

  languagePills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  languagePill: {
    height: 25,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  languagePillText: { letterSpacing: 0.05 },
  currentLanguage: { fontFamily: fonts.regular, marginTop: -4 },
  countryRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 8 },
  countryText: { flex: 1, minWidth: 0, gap: 1 },
  countryTitle: { fontFamily: fonts.semibold },
  countrySubtitle: { fontFamily: fonts.regular },
  countryValue: { fontFamily: fonts.medium, maxWidth: 120, textAlign: 'right' },
  inlineError: { fontFamily: fonts.medium, lineHeight: 15 },

  footer: { fontFamily: fonts.regular, textAlign: 'center', marginTop: 6 },

  pickerSheet: { height: 440 },
  sheetStack: { gap: 12 },
  sheetHint: { fontFamily: fonts.regular, lineHeight: 19 },
  sheetMeta: { fontFamily: fonts.regular, paddingHorizontal: spacing.base, paddingVertical: spacing.md },
  sheetAlert: { fontFamily: fonts.medium, lineHeight: 18 },
  sheetSectionLabel: {
    fontFamily: fonts.semibold,
    letterSpacing: 0.9,
    marginTop: 4,
  },

  timePanel: {
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  timePanelTitle: { fontFamily: fonts.semibold },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  timeChip: {
    minWidth: 62,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  timeChipText: { fontFamily: fonts.medium },

  textSizeRow: { paddingHorizontal: spacing.base, paddingVertical: spacing.md, gap: spacing.md },
  textSizeHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconChip: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSizeLabel: { flex: 1, fontFamily: fonts.medium },
  textSizeValue: { fontFamily: fonts.semibold },
  textSizeButtons: { flexDirection: 'row', gap: spacing.sm },
  textSizeButton: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },

  personalityControl: { paddingHorizontal: spacing.base, paddingVertical: spacing.sm, gap: spacing.sm },
  personalityLabel: { fontFamily: fonts.medium },

  aboutSheet: { gap: 12 },
  aboutBody: { fontFamily: fonts.regular, lineHeight: 21 },
  aboutVersion: { fontFamily: fonts.medium },
  resetHint: { fontFamily: fonts.regular, textAlign: 'center' },

  infoSheetBody: { gap: 12 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  infoText: { flex: 1, fontFamily: fonts.regular, lineHeight: 21 },
});
