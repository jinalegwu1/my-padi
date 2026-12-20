import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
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
import { PadiLogo } from '@/components/padi-logo';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { fonts, spacing, useChatDesign, useType } from '@/constants/theme';
import { findCountry } from '@/data/countries';
import { languageLabel } from '@/data/languages';
import { usePreferences } from '@/hooks/use-preferences';
import { useSignOut } from '@/hooks/use-sign-out';
import {
  normalizeEntitlement,
  sessionEntitlement,
  syncAccountEntitlement,
} from '@/lib/account-entitlement';
import { syncAccountCountry } from '@/lib/account-country';
import { readSession, subscribeSession, type AppSession } from '@/lib/session';
import type { ResponsePresentation } from '@/types';

const NAV_HEIGHT = 84;
const COLUMN_WIDTH = 430;

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  const first = Array.from(parts[0])[0] ?? 'P';
  const last = parts.length > 1
    ? Array.from(parts[parts.length - 1])[0] ?? ''
    : Array.from(parts[0])[1] ?? '';
  return `${first}${last}`.toUpperCase();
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

function AccountRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: 'settings-outline' | 'shield-checkmark-outline';
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const design = useChatDesign();
  const scale = usePreferences().preferences.textScale ?? 1;
  const tileGradient = design.card.iconTileGradient;

  return (
    <CardSurface radius={18} style={styles.accountRowWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        onPress={onPress}
        style={({ pressed }) => [styles.accountRow, pressed && { opacity: 0.72 }]}>
        <View style={[styles.accountIconTile, { backgroundColor: design.card.iconTile }]}>
          {tileGradient ? (
            <LinearGradient
              colors={tileGradient as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <Ionicons name={icon} size={17} color={design.card.icon} />
        </View>
        <View style={styles.accountText}>
          <Text style={[styles.accountTitle, { color: design.card.title, fontSize: 12.3 * scale }]}>
            {title}
          </Text>
          <Text style={[styles.accountSubtitle, { color: design.card.muted, fontSize: 9.7 * scale }]}>
            {subtitle}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={design.card.muted} />
      </Pressable>
    </CardSurface>
  );
}

/**
 * Profile — real account identity, membership and shortcuts. PADI's backend
 * does not provide a phone number, photo, billing date or purchase flow, so
 * those are deliberately not invented here.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const design = useChatDesign();
  const type = useType();
  const insets = useSafeAreaInsets();
  const { preferences } = usePreferences();
  const signOut = useSignOut();
  const scale = preferences.textScale ?? 1;

  const [session, setSession] = useState<AppSession | null>(null);
  const [entitlement, setEntitlement] = useState<ResponsePresentation | null>(null);
  const [accountCountry, setAccountCountry] = useState<string | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signOutNotice, setSignOutNotice] = useState<string | null>(null);
  const [infoSheet, setInfoSheet] = useState<'upgrade' | 'benefits' | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setLoadError(null);

      const load = async () => {
        const current = await readSession();
        if (!active) return;
        setSession(current);
        setEntitlement(sessionEntitlement(current));
        setLoading(false);
        if (!current) {
          setAccountCountry(undefined);
          return;
        }

        try {
          const country = await syncAccountCountry(current);
          if (active) setAccountCountry(country || null);
        } catch {
          if (active) setAccountCountry(null);
        }

        try {
          const synced = await syncAccountEntitlement(current);
          if (active) setEntitlement(synced);
        } catch {
          if (active) setEntitlement(sessionEntitlement(current));
        }
      };

      void load().catch(() => {
        if (active) {
          setSession(null);
          setLoadError('Your profile could not be loaded. Please try again.');
        }
      }).finally(() => {
        if (active) setLoading(false);
      });

      const unsubscribe = subscribeSession(() => {
        void readSession()
          .then((current) => {
            if (!active) return;
            setSession(current);
            setEntitlement(sessionEntitlement(current));
          })
          .catch(() => {
            if (active) setSession(null);
          });
      });

      return () => {
        active = false;
        unsubscribe();
      };
    }, []),
  );

  useEffect(() => {
    setInfoSheet(null);
    setSignOutError(null);
    setSignOutNotice(null);
  }, [session?.user.id]);

  const handleSignOut = useCallback(async () => {
    if (!session || signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    setSignOutNotice(null);
    try {
      const result = await signOut(session);
      setSession(null);
      setEntitlement(null);
      if (!result.ok) {
        setSignOutError(result.error ?? 'The saved session could not be cleared.');
      } else if (result.notice) {
        setSignOutNotice(result.notice);
      }
    } finally {
      setSigningOut(false);
    }
  }, [session, signOut, signingOut]);

  const countryCode = accountCountry ?? preferences.countryCode;
  const country = findCountry(countryCode);
  const language = languageLabel(preferences.languageCode);
  const membership = entitlement ? normalizeEntitlement(entitlement) : 'standard';
  const premiumMember = membership === 'premium';
  const displayName = session?.user.full_name || preferences.displayName || 'PADI member';
  const initials = initialsFor(displayName);
  const meta = country
    ? `${country.flag} ${country.name} · ${language}`
    : `Language: ${language}`;
  const navSpace = NAV_HEIGHT + insets.bottom;

  const avatarGradient: readonly [string, string] = design.premium
    ? design.scheme === 'dark'
      ? ['#9b203e', '#450a18']
      : ['#6b1026', '#390611']
    : design.scheme === 'dark'
      ? ['#8c1a35', '#430611']
      : ['#430611', '#7a1028'];

  const standardIdentityCard = (
    <CardSurface radius={24} style={styles.identityCard}>
      <RadialGlow
        color={design.membership.cardHalo}
        opacity={0.16}
        size={170}
        style={{ right: -54, top: -64 }}
      />
      <View style={styles.standardHeroRow}>
        <View style={styles.standardAvatarWrap}>
          <View
            style={[
              styles.standardAvatarRing,
              { borderColor: design.membership.cardHalo },
            ]}
          />
          <LinearGradient
            colors={avatarGradient as unknown as readonly [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.standardAvatar,
              { borderColor: design.membership.cardHalo },
            ]}>
            <Text style={[styles.standardInitials, { fontSize: 24 * scale }]}>{initials}</Text>
          </LinearGradient>
        </View>

        <View style={styles.standardHeroText}>
          <Text
            numberOfLines={2}
            style={[styles.standardName, { color: design.card.title, fontSize: 19 * scale }]}>
            {displayName}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.standardTagline, { color: design.card.muted, fontSize: 11.6 * scale }]}>
            {premiumMember ? 'Your private digital confidant' : 'Your personal digital best friend'}
          </Text>

          <View style={styles.standardBadgeRow}>
            <View
              style={[
                styles.memberBadge,
                {
                  backgroundColor: design.card.iconTile,
                  borderColor: design.scheme === 'dark' ? design.nav.activePill : design.identityPill.text,
                },
              ]}>
              <MaterialCommunityIcons
                name="crown-outline"
                size={11}
                color={design.identityPill.text}
              />
              <Text
                style={[
                  styles.memberBadgeText,
                  { color: design.identityPill.text, fontSize: 8.8 * scale },
                ]}>
                Standard member
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open account preferences"
              onPress={() => router.push('/(tabs)/settings')}
              style={({ pressed }) => [
                styles.preferencesButton,
                { backgroundColor: design.membership.primaryButtonBackground, opacity: pressed ? 0.78 : 1 },
              ]}>
              <Ionicons
                name="options-outline"
                size={13}
                color={design.membership.primaryButtonText}
              />
              <Text
                style={[
                  styles.preferencesButtonText,
                  { color: design.membership.primaryButtonText, fontSize: 9.8 * scale },
                ]}>
                Preferences
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={[styles.identityDivider, { backgroundColor: design.card.border }]} />
      <View style={styles.identityMetaRow}>
        <Ionicons name="location-outline" size={13} color={design.card.muted} />
        <Text
          numberOfLines={1}
          style={[styles.identityMeta, { color: design.card.muted, fontSize: 9.7 * scale }]}>
          {meta}
        </Text>
      </View>
    </CardSurface>
  );

  const premiumIdentityHero = (
    <LinearGradient
      colors={design.membership.heroGradient as unknown as readonly [string, string, string]}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.premiumHero, { borderColor: design.membership.cardBorder }]}>
      <RadialGlow
        color={design.membership.cardHalo}
        opacity={0.24}
        size={190}
        style={{ right: -62, top: -62 }}
      />
      <View style={styles.premiumHeroRow}>
        <View style={styles.premiumAvatarWrap}>
          <View
            style={[
              styles.premiumAvatarRing,
              { borderColor: design.membership.cardBorder },
            ]}
          />
          <LinearGradient
            colors={avatarGradient as unknown as readonly [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.premiumAvatar,
              { borderColor: design.membership.cardBorder },
            ]}>
            <Text style={[styles.premiumInitials, { fontSize: 25 * scale }]}>{initials}</Text>
          </LinearGradient>
        </View>

        <View style={styles.premiumHeroText}>
          <Text
            numberOfLines={2}
            style={[styles.premiumName, { color: design.membership.bannerTitle, fontSize: 19.5 * scale }]}>
            {displayName}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.premiumTagline, { color: design.membership.bannerDetails, fontSize: 11.6 * scale }]}>
            Your private digital confidant
          </Text>

          <View
            style={[
              styles.premiumChip,
              { backgroundColor: design.membership.cardIcon },
            ]}>
            <Ionicons name="star" size={11} color="#2b1c0d" />
            <Text
              style={[
                styles.premiumChipText,
                { fontSize: 8.7 * scale },
              ]}>
              PADI PREMIUM
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account preferences"
            onPress={() => router.push('/(tabs)/settings')}
            style={({ pressed }) => [
              styles.premiumPreferencesButton,
              { opacity: pressed ? 0.78 : 1 },
            ]}>
            <Ionicons name="options-outline" size={13} color="#59091c" />
            <Text
              style={[
                styles.premiumPreferencesText,
                { fontSize: 10 * scale },
              ]}>
              Preferences
            </Text>
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.premiumDivider,
          { backgroundColor: design.membership.cardBorder },
        ]}
      />
      <View style={styles.premiumMetaRow}>
        <Ionicons
          name="location-outline"
          size={13}
          color={design.scheme === 'dark' ? '#e7cb90' : '#d8b46d'}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.premiumMeta,
            {
              color: design.scheme === 'dark' ? '#e7cb90' : '#d8b46d',
              fontSize: 9.4 * scale,
            },
          ]}>
          {meta}
        </Text>
      </View>
    </LinearGradient>
  );

  const membershipCard = premiumMember && design.premium ? (
    <LinearGradient
      colors={design.membership.cardGradient as unknown as readonly [string, string]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.membershipCard, styles.premiumMembershipCard, { borderColor: design.membership.cardBorder }]}>
      <RadialGlow
        color={design.membership.cardHalo}
        opacity={0.2}
        size={168}
        style={{ right: -54, top: -54 }}
      />
      <View style={styles.membershipHeader}>
        <View
          style={[
            styles.membershipIconTile,
            { backgroundColor: design.membership.cardIconTile },
          ]}>
          {design.membership.cardIconTileGradient ? (
            <LinearGradient
              colors={design.membership.cardIconTileGradient as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <MaterialCommunityIcons name="crown-outline" size={20} color={design.membership.cardIcon} />
        </View>

        <View style={styles.membershipTitleRow}>
          <Text
            style={[
              styles.membershipTitle,
              { color: design.membership.cardTitle, fontSize: 14.5 * scale },
            ]}>
            PADI Premium
          </Text>
          <View style={[styles.activeBadge, { backgroundColor: design.membership.cardIcon }]}>
            <Text style={[styles.activeBadgeText, { fontSize: 8.1 * scale }]}>ACTIVE</Text>
          </View>
        </View>
      </View>

      <View style={styles.membershipCopy}>
        <Text
          style={[
            styles.membershipDetailStrong,
            { color: design.membership.cardTitle, fontSize: 9.8 * scale },
          ]}>
          Active on this account
        </Text>
        <Text
          style={[
            styles.membershipDescription,
            { color: design.card.muted, fontSize: 9.1 * scale },
          ]}>
          Refined response cards · Burgundy & gold presentation
        </Text>
      </View>

      <View style={styles.membershipActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account preferences"
          onPress={() => router.push('/(tabs)/settings')}
          style={({ pressed }) => [
            styles.membershipActionButton,
            {
              backgroundColor: design.membership.primaryButtonBackground,
              borderColor: design.membership.cardBorder,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <Text
            style={[
              styles.membershipActionText,
              { color: design.membership.primaryButtonText, fontSize: 9.1 * scale },
            ]}>
            Preferences
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View PADI Premium benefits"
          onPress={() => setInfoSheet('benefits')}
          style={({ pressed }) => [
            styles.membershipActionButton,
            {
              backgroundColor: '#fff9ee',
              borderColor: design.membership.cardBorder,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <Text style={[styles.membershipActionText, { color: '#59091c', fontSize: 9.1 * scale }]}>
            Benefits
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  ) : (
    <LinearGradient
      colors={design.membership.cardGradient as unknown as readonly [string, string]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.membershipCard, { borderColor: design.membership.cardBorder }]}>
      <RadialGlow
        color={design.membership.cardHalo}
        opacity={0.16}
        size={160}
        style={{ right: -46, top: -46 }}
      />
      <View style={styles.membershipHeader}>
        <View
          style={[
            styles.membershipIconTile,
            { backgroundColor: design.membership.cardIconTile },
          ]}>
          {design.membership.cardIconTileGradient ? (
            <LinearGradient
              colors={design.membership.cardIconTileGradient as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <MaterialCommunityIcons name="crown-outline" size={20} color={design.membership.cardIcon} />
        </View>

        <View style={styles.membershipText}>
          <Text
            style={[
              styles.membershipTitle,
              { color: design.membership.cardTitle, fontSize: 13.6 * scale },
            ]}>
            Standard membership
          </Text>
          <Text
            style={[
              styles.membershipDetails,
              { color: design.membership.cardDetails, fontSize: 9.5 * scale },
            ]}>
            Core PADI experience · Private by design
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Learn about PADI Premium"
          onPress={() => setInfoSheet('upgrade')}
          style={({ pressed }) => [
            styles.upgradeButton,
            { backgroundColor: design.membership.primaryButtonBackground, opacity: pressed ? 0.78 : 1 },
          ]}>
          <Text
            style={[
              styles.upgradeButtonText,
              { color: design.membership.primaryButtonText, fontSize: 10 * scale },
            ]}>
            Upgrade
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  );

  return (
    <View testID="profile-screen" style={[styles.root, { backgroundColor: design.background }]}>
      <ChatBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.column, { maxWidth: COLUMN_WIDTH }]}>
          <AppHeader
            title="Profile"
            subtitle={design.premium ? 'Your PADI membership' : 'Your space, your story'}
            rightAction="star"
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: navSpace + 26 }]}>
            {loading ? (
              <View style={styles.centerBlock}>
                <ActivityIndicator color={design.premium ? design.membership.cardIcon : design.identityPill.text} />
              </View>
            ) : !session ? (
              <CardSurface radius={design.premium ? 22 : 20} style={styles.signedOutCard}>
                <PadiLogo size={64} />
                <Text
                  style={[
                    styles.signedOutTitle,
                    { color: design.card.title, fontSize: type.subheading },
                  ]}>
                  Sign in to view your profile
                </Text>
                <Text
                  style={[
                    styles.signedOutText,
                    { color: design.card.muted, fontSize: type.caption },
                  ]}>
                  Your name, membership and preferences stay private to your account.
                </Text>
                {signOutNotice ? (
                  <Text
                    accessibilityRole="alert"
                    style={[styles.noticeText, { color: design.card.muted, fontSize: type.caption }]}>
                    {signOutNotice}
                  </Text>
                ) : null}
                {loadError ? (
                  <Text
                    accessibilityRole="alert"
                    style={[styles.noticeText, { color: design.error.text, fontSize: type.caption }]}>
                    {loadError}
                  </Text>
                ) : null}
                <View style={styles.signedOutAction}>
                  <Button title="Sign in" onPress={() => router.push('/auth')} />
                </View>
              </CardSurface>
            ) : (
              <>
                {design.premium ? premiumIdentityHero : standardIdentityCard}
                {!design.premium && premiumMember ? (
                  <View
                    style={[
                      styles.planNotice,
                      { backgroundColor: design.card.background, borderColor: design.card.border },
                    ]}>
                    <Ionicons name="star" size={14} color={design.identityPill.star} />
                    <Text style={[styles.planNoticeText, { color: design.card.muted, fontSize: 10.5 * scale }]}>
                      Your account is on PADI Premium. Choose Premium under Settings → Appearance to switch the presentation.
                    </Text>
                  </View>
                ) : null}

                {membershipCard}

                <AccountRow
                  icon="settings-outline"
                  title="Account preferences"
                  subtitle="Language, reminders & personalisation"
                  onPress={() => router.push('/(tabs)/settings')}
                />
                <AccountRow
                  icon="shield-checkmark-outline"
                  title="Account management"
                  subtitle="Security, data & linked devices"
                  onPress={() => router.push('/(tabs)/settings')}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign out"
                  accessibilityState={{ disabled: signingOut, busy: signingOut }}
                  disabled={signingOut}
                  onPress={() => void handleSignOut()}
                  style={({ pressed }) => [
                    styles.signOutButton,
                    {
                      backgroundColor: design.card.background,
                      borderColor: design.premium
                        ? design.membership.cardBorder
                        : design.scheme === 'dark'
                          ? design.nav.activePill
                          : design.identityPill.text,
                      opacity: signingOut ? 0.6 : pressed ? 0.78 : 1,
                    },
                  ]}>
                  {signingOut ? (
                    <ActivityIndicator color={design.identityPill.text} />
                  ) : (
                    <>
                      <Ionicons
                        name="log-out-outline"
                        size={17}
                        color={design.premium && design.scheme === 'dark' ? design.membership.cardIcon : design.identityPill.text}
                      />
                      <Text
                        style={[
                          styles.signOutText,
                          {
                            color: design.premium && design.scheme === 'dark' ? design.membership.cardIcon : design.identityPill.text,
                            fontSize: 12.3 * scale,
                          },
                        ]}>
                        Sign out
                      </Text>
                    </>
                  )}
                </Pressable>

                {signOutError ? (
                  <Text
                    accessibilityRole="alert"
                    style={[styles.feedbackText, { color: design.error.text, fontSize: type.caption }]}>
                    {signOutError}
                  </Text>
                ) : null}
                {signOutNotice ? (
                  <Text
                    accessibilityRole="alert"
                    style={[styles.feedbackText, { color: design.card.muted, fontSize: type.caption }]}>
                    {signOutNotice}
                  </Text>
                ) : null}

                <Text
                  style={[
                    styles.footer,
                    { color: design.card.muted, fontSize: 9.2 * scale },
                  ]}>
                  {premiumMember || design.premium
                    ? 'PADI Premium · Private by design'
                    : 'PADI v1.0 · Private by design'}
                </Text>
              </>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
      <BottomNav />

      <Sheet
        visible={infoSheet !== null}
        title={infoSheet === 'benefits' ? 'PADI Premium' : 'Explore PADI Premium'}
        subtitle={infoSheet === 'benefits' ? 'Included with your plan' : 'A more refined PADI experience'}
        onClose={() => setInfoSheet(null)}
        scroll={false}
        footer={<Button title="Close" variant="secondary" onPress={() => setInfoSheet(null)} />}>
        <View style={styles.infoSheetBody}>
          {infoSheet === 'benefits' ? (
            <>
              {[
                'Refined response cards for structured answers',
                'Rich burgundy and gold presentation',
                'Modern Luxury typography and generous spacing',
                'The same warm, funny, emotionally aware PADI',
              ].map((benefit) => (
                <View key={benefit} style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={17} color={design.identityPill.star} />
                  <Text style={[styles.infoText, { color: design.card.title, fontSize: type.bodySmall }]}>
                    {benefit}
                  </Text>
                </View>
              ))}
            </>
          ) : (
            <>
              <Text style={[styles.infoText, { color: design.card.title, fontSize: type.bodySmall }]}>
                Your account is on the Standard plan. PADI Premium adds refined response cards and a rich burgundy-and-gold presentation while keeping PADI’s warm personality.
              </Text>
              <Text style={[styles.infoText, { color: design.card.muted, fontSize: type.caption }]}>
                Self-serve upgrades are not available in the app yet. Your account plan is managed by PADI.
              </Text>
            </>
          )}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  content: { paddingHorizontal: spacing.base, paddingTop: 14, gap: 10 },
  centerBlock: { minHeight: 360, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  surface: { borderWidth: 1, overflow: 'hidden' },

  identityCard: { minHeight: 166, position: 'relative' },
  standardHeroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    paddingLeft: 18,
    paddingRight: 16,
    paddingTop: 24,
  },
  standardAvatarWrap: { width: 94, height: 94, alignItems: 'center', justifyContent: 'center' },
  standardAvatarRing: {
    position: 'absolute',
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 1,
  },
  standardAvatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  standardInitials: { color: '#fcfaf2', fontFamily: fonts.heading },
  standardHeroText: { flex: 1, minWidth: 0, paddingTop: 1, gap: 4 },
  standardName: { fontFamily: fonts.heading, letterSpacing: -0.25 },
  standardTagline: { fontFamily: fonts.regular },
  standardBadgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 },
  memberBadge: {
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  memberBadgeText: { fontFamily: fonts.semibold },
  preferencesButton: {
    height: 30,
    borderRadius: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  preferencesButtonText: { fontFamily: fonts.semibold },
  identityDivider: { height: 1, marginHorizontal: 18, marginTop: 13 },
  identityMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  identityMeta: { flex: 1, fontFamily: fonts.regular },

  premiumHero: {
    minHeight: 196,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  premiumHeroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  premiumAvatarWrap: { width: 98, height: 98, alignItems: 'center', justifyContent: 'center' },
  premiumAvatarRing: {
    position: 'absolute',
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 1,
  },
  premiumAvatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumInitials: { color: '#fffbf2', fontFamily: fonts.heading },
  premiumHeroText: { flex: 1, minWidth: 0, gap: 3 },
  premiumName: { fontFamily: fonts.heading, letterSpacing: -0.2 },
  premiumTagline: { fontFamily: fonts.regular },
  premiumChip: {
    alignSelf: 'flex-start',
    height: 24,
    borderRadius: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  premiumChipText: {
    color: '#2b1c0d',
    fontFamily: fonts.semibold,
    letterSpacing: 0.55,
  },
  premiumPreferencesButton: {
    alignSelf: 'flex-start',
    height: 30,
    borderRadius: 10,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fff9ee',
    borderWidth: 1,
    borderColor: 'rgba(234,210,157,0.9)',
    marginTop: 2,
  },
  premiumPreferencesText: { color: '#59091c', fontFamily: fonts.semibold },
  premiumDivider: { height: 1, marginHorizontal: 20, marginTop: 12, opacity: 0.22 },
  premiumMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  premiumMeta: { flex: 1, fontFamily: fonts.regular },

  planNotice: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planNoticeText: { flex: 1, fontFamily: fonts.regular, lineHeight: 15 },

  membershipCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    padding: 14,
    minHeight: 96,
  },
  premiumMembershipCard: { borderRadius: 22, minHeight: 122 },
  membershipHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  membershipIconTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(199,158,71,0.55)',
  },
  membershipText: { flex: 1, minWidth: 0, paddingTop: 1, gap: 4 },
  membershipTitleRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  membershipTitle: { fontFamily: fonts.heading, letterSpacing: -0.15 },
  activeBadge: { height: 19, borderRadius: 7, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  activeBadgeText: { color: '#2b1c0d', fontFamily: fonts.bold, letterSpacing: 0.65 },
  membershipCopy: { paddingLeft: 48, paddingTop: 6, gap: 2 },
  membershipDetailStrong: { fontFamily: fonts.medium },
  membershipDescription: { fontFamily: fonts.regular },
  membershipDetails: { fontFamily: fonts.regular },
  membershipActions: { flexDirection: 'row', gap: 8, marginTop: 12, paddingLeft: 48 },
  membershipActionButton: {
    height: 27,
    minWidth: 88,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  membershipActionText: { fontFamily: fonts.semibold },
  upgradeButton: {
    height: 30,
    minWidth: 68,
    borderRadius: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 11,
  },
  upgradeButtonText: { fontFamily: fonts.semibold },

  accountRowWrap: { minHeight: 60 },
  accountRow: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  accountIconTile: {
    width: 30,
    height: 30,
    borderRadius: 9.6,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(199,158,71,0.45)',
  },
  accountText: { flex: 1, minWidth: 0, gap: 3 },
  accountTitle: { fontFamily: fonts.semibold },
  accountSubtitle: { fontFamily: fonts.regular },

  signOutButton: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  signOutText: { fontFamily: fonts.semibold },

  footer: { fontFamily: fonts.regular, textAlign: 'center', marginTop: 8 },
  feedbackText: { fontFamily: fonts.medium, textAlign: 'center', lineHeight: 18 },

  signedOutCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
  },
  signedOutTitle: { fontFamily: fonts.heading, textAlign: 'center' },
  signedOutText: { fontFamily: fonts.regular, textAlign: 'center', lineHeight: 19 },
  signedOutAction: { alignSelf: 'stretch', marginTop: 8 },
  noticeText: { fontFamily: fonts.medium, textAlign: 'center', lineHeight: 18 },

  infoSheetBody: { gap: 12 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  infoText: { flex: 1, fontFamily: fonts.regular, lineHeight: 21 },
});
