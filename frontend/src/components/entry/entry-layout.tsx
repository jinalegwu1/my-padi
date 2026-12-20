import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountryPicker } from '@/components/onboarding/country-picker';
import { PadiLogo } from '@/components/padi-logo';
import { fonts, useEntryColors } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';
import type { Country } from '@/types';

/** Accessibility text scale for the approved entry screens. */
export function useEntryScale(): number {
  const { preferences } = usePreferences();
  return preferences.textScale;
}

type EntryScreenProps = {
  children: ReactNode;
  header?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  footer?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  watermark?: boolean;
};

/**
 * The approved 390 × 844 PADI entry frame. On wide screens it is centred with
 * the original lion watermark; on phones it fills the available screen.
 */
export function EntryScreen({
  children,
  header,
  onBack,
  backLabel,
  footer = true,
  contentStyle,
  watermark = true,
}: EntryScreenProps) {
  const colors = useEntryColors();
  const { width, height } = useWindowDimensions();
  const desktop = width >= 700;
  const frameHeight = desktop ? Math.min(844, height - 24) : undefined;
  const backdrop = colors.scheme === 'dark' ? '#0D0D0D' : '#EAE4D8';

  return (
    <SafeAreaView
      style={[styles.page, { backgroundColor: desktop ? backdrop : colors.background }]}
      edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[
            styles.frame,
            desktop
              ? {
                  width: 390,
                  height: frameHeight,
                  borderRadius: 32,
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                  shadowOpacity: colors.scheme === 'dark' ? 0.45 : 0.16,
                  shadowRadius: 30,
                  shadowOffset: { width: 0, height: 14 },
                  elevation: 8,
                }
              : styles.frameMobile,
            { backgroundColor: colors.background },
          ]}>
          <View style={[styles.accent, { backgroundColor: colors.accent }]} />
          {watermark ? (
            <View pointerEvents="none" style={styles.watermark} accessible={false}>
              <PadiLogo
                size={Math.min(desktop ? 304 : Math.round(width * 0.78), 304)}
                opacity={colors.watermarkOpacity}
              />
            </View>
          ) : null}
          {header ?? (onBack ? <EntryHeader onBack={onBack} backLabel={backLabel} /> : null)}
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={[styles.content, contentStyle]}>{children}</View>
            {footer ? <EntryFooter /> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/**
 * Back navigation plus the centred complete original PADI logo.
 * Matches the 76 × 76 header logo at (157, 8) and the 36 × 48 back glyph
 * at (24, 22) on the approved 390 × 844 entry frame.
 */
export function EntryHeader({
  onBack,
  backLabel = 'Back',
  right,
}: {
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
}) {
  const colors = useEntryColors();
  const scale = useEntryScale();

  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={10}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}>
          <Text
            style={[
              styles.backGlyph,
              { color: colors.brandText, fontSize: 32 * scale, lineHeight: 32 * scale },
            ]}>
            ‹
          </Text>
        </Pressable>
      ) : null}
      <View pointerEvents="none" style={styles.headerLogo} testID="entry-header-logo">
        <PadiLogo size={76} accessible />
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function EntryFooter() {
  const colors = useEntryColors();
  const scale = useEntryScale();
  return (
    <View style={styles.footer}>
      <View
        testID="entry-footer-line"
        style={[styles.footerLine, { backgroundColor: colors.accent }]}
      />
      <Text
        style={[
          styles.footerText,
          { color: colors.footer, fontSize: 9 * scale, lineHeight: 16 * scale },
        ]}>
        HONORING OUR ROOTS. BUILDING OUR FUTURE.
      </Text>
    </View>
  );
}

export function EntryProgress({ label, progress }: { label: string; progress?: number }) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  return (
    <View style={styles.progressWrap}>
      <Text
        style={[
          styles.progressLabel,
          {
            color: colors.brandText,
            fontSize: 10 * scale,
            lineHeight: 14 * scale,
            textAlign: 'center',
          },
        ]}>
        {label}
      </Text>
      {progress !== undefined ? (
        <View
          testID="entry-progress-track"
          style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.progressActive,
              {
                backgroundColor: colors.progressActive,
                width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

export function EntryHeading({
  eyebrow,
  title,
  description,
  titleSize = 34,
  titleLineHeight,
  descriptionSize = 14,
  descriptionLineHeight,
  descriptionGap = 14,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  titleSize?: number;
  titleLineHeight?: number;
  descriptionSize?: number;
  descriptionLineHeight?: number;
  descriptionGap?: number;
  align?: 'left' | 'center';
}) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const size = titleSize * scale;

  return (
    <View>
      {eyebrow ? (
        <Text
          style={[
            styles.eyebrow,
            {
              color: colors.brandText,
              fontSize: 10 * scale,
              lineHeight: 14 * scale,
              textAlign: align,
            },
          ]}>
          {eyebrow}
        </Text>
      ) : null}
      <Text
        accessibilityRole="header"
        style={[
          styles.heading,
          {
            color: colors.text,
            fontSize: size,
            lineHeight: (titleLineHeight ?? titleSize * 1.26) * scale,
            textAlign: align,
            marginTop: eyebrow ? 12 * scale : 0,
          },
        ]}>
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            styles.description,
            {
              color: colors.textSecondary,
              fontSize: descriptionSize * scale,
              lineHeight: (descriptionLineHeight ?? descriptionSize * 1.55) * scale,
              textAlign: align,
              marginTop: descriptionGap * scale,
            },
          ]}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

type EntryButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
};

export function EntryButton({
  title,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  accessibilityLabel,
  style,
  textStyle,
  testID,
}: EntryButtonProps) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const inactive = busy || disabled;
  const secondary = variant === 'secondary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ busy, disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        secondary
          ? {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderWidth: 1,
              minHeight: 54,
              borderRadius: 18,
            }
          : {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
              borderColor: colors.primaryBorder,
              borderWidth: 1,
              minHeight: 58,
              borderRadius: 18,
            },
        inactive && { opacity: 0.55 },
        pressed && !inactive && { opacity: 0.92, transform: [{ scale: 0.995 }] },
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={secondary ? colors.link : colors.onPrimary} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            {
              color: secondary ? colors.link : colors.onPrimary,
              fontSize: (secondary ? 14 : 16) * scale,
              lineHeight: (secondary ? 18 : 20) * scale,
              letterSpacing: secondary ? 0 : 0.2,
            },
            textStyle,
          ]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

type EntryTextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  style?: StyleProp<TextStyle>;
  rightAction?: { label: string; accessibilityLabel?: string; onPress: () => void };
  height?: number;
  radius?: number;
  labelGap?: number;
};

export function EntryTextField({
  label,
  error = false,
  containerStyle,
  inputStyle,
  style,
  rightAction,
  height = 48,
  radius = 12,
  labelGap = 4,
  onFocus,
  onBlur,
  ...props
}: EntryTextFieldProps) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.inputBorder;
  const labelStyle = {
    color: error ? colors.danger : colors.brandText,
    fontSize: 10 * scale,
    lineHeight: 14 * scale,
  };

  return (
    <View style={[styles.fieldGroup, { gap: labelGap }]}>
      <Text style={[styles.fieldLabel, labelStyle]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputShell,
          {
            minHeight: height,
            borderRadius: radius,
            backgroundColor: colors.inputBackground,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
          },
          containerStyle,
        ]}>
        <TextInput
          {...props}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.placeholder}
          style={[
            styles.input,
            { color: colors.text, fontSize: 14 * scale, lineHeight: 20 * scale },
            inputStyle,
            style,
          ]}
        />
        {rightAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rightAction.accessibilityLabel ?? rightAction.label}
            onPress={rightAction.onPress}
            hitSlop={10}
            style={styles.rightAction}>
            <Text
              style={[
                styles.rightActionText,
                { color: colors.link, fontSize: 11 * scale, lineHeight: 16 * scale },
              ]}>
              {rightAction.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

type PhoneInputRowProps = {
  label?: string;
  country: Country | null;
  onPressCountry: () => void;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  accessibilityLabel: string;
  height?: number;
  radius?: number;
  error?: boolean;
  variant?: 'compact' | 'detailed';
  labelGap?: number;
  inputFontSize?: number;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  autoComplete?: TextInputProps['autoComplete'];
  editable?: boolean;
};

export function PhoneInputRow({
  label = 'PHONE NUMBER',
  country,
  onPressCountry,
  value,
  onChangeText,
  placeholder = '000 000 0000',
  accessibilityLabel,
  height = 48,
  radius = 12,
  error = false,
  variant = 'compact',
  labelGap = 4,
  inputFontSize = 14,
  returnKeyType = 'next',
  onSubmitEditing,
  autoComplete = 'tel-national',
  editable = true,
}: PhoneInputRowProps) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.inputBorder;
  const detailed = variant === 'detailed';
  const labelStyle = {
    color: error ? colors.danger : colors.brandText,
    fontSize: 10 * scale,
    lineHeight: 14 * scale,
  };

  return (
    <View style={[styles.fieldGroup, { gap: labelGap }]}>
      <Text style={[styles.fieldLabel, labelStyle]}>
        {label}
      </Text>
      <View
        style={[
          styles.phoneShell,
          {
            minHeight: height,
            borderRadius: radius,
            backgroundColor: colors.inputBackground,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
          },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={country ? `${country.name}, ${country.dialCode}` : 'Choose country code'}
          onPress={onPressCountry}
          disabled={!editable}
          style={({ pressed }) => [
            detailed ? styles.countryCodeButtonDetailed : styles.countryCodeButton,
            { minHeight: Math.max(0, height - 2) },
            pressed && { opacity: 0.65 },
          ]}>
          {detailed ? (
            <>
              <Text
                style={[
                  styles.countryFlag,
                  { fontSize: 25 * scale, lineHeight: 28 * scale, width: 32 },
                ]}>
                {country?.flag ?? '🌍'}
              </Text>
              <View style={styles.detailedCountryText}>
                <Text
                  numberOfLines={1}
                  style={[styles.detailedCountryName, { color: colors.text, fontSize: 16 * scale }]}>
                  {country?.name ?? 'Country'}
                </Text>
                <Text
                  style={[styles.countryDial, { color: colors.textSecondary, fontSize: 13 * scale }]}>
                  {country?.dialCode ?? 'Code'}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={16} color={colors.brandText} />
            </>
          ) : (
            <>
              <Text style={[styles.countryDial, { color: colors.text, fontSize: 14 * scale }]}>
                {country?.dialCode ?? 'Code'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.brandText} />
            </>
          )}
        </Pressable>
        <View
          style={[
            detailed ? styles.phoneDividerDetailed : styles.phoneDivider,
            { backgroundColor: colors.inputBorder },
          ]}
        />
        <TextInput
          accessibilityLabel={accessibilityLabel}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          keyboardType="phone-pad"
          autoComplete={autoComplete}
          textContentType="telephoneNumber"
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.phoneInput,
            {
              color: colors.text,
              fontSize: inputFontSize * scale,
              lineHeight: (inputFontSize + 6) * scale,
              paddingHorizontal: detailed ? 14 : 12,
            },
          ]}
        />
      </View>
    </View>
  );
}

export function EntryBanner({
  kind,
  message,
}: {
  kind: 'error' | 'success' | 'info';
  message: string;
}) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const tone =
    kind === 'error'
      ? { background: colors.dangerSoft, foreground: colors.danger, icon: 'alert-circle' as const }
      : kind === 'success'
        ? { background: colors.successSoft, foreground: colors.success, icon: 'checkmark-circle' as const }
        : { background: colors.surfaceMuted, foreground: colors.textSecondary, icon: 'information-circle' as const };

  return (
    <View
      accessibilityRole={kind === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: tone.background, borderColor: tone.foreground }]}>
      <Ionicons name={tone.icon} size={17} color={tone.foreground} />
      <Text style={[styles.bannerText, { color: tone.foreground, fontSize: 12 * scale }]}>
        {message}
      </Text>
    </View>
  );
}

type EntrySheetProps = {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  selectedCode: string | null;
  onSelect: (country: Country) => void;
  searchPlaceholder?: string;
};

/** Entry-styled bottom sheet containing the searchable country list. */
export function EntrySheet({
  visible,
  title,
  subtitle,
  onClose,
  selectedCode,
  onSelect,
  searchPlaceholder = 'Search countries',
}: EntrySheetProps) {
  const colors = useEntryColors();
  const scale = useEntryScale();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={styles.sheetDismiss}
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheetPanel,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16),
              height: Math.min(height * 0.74, 640),
            },
          ]}>
          <View style={[styles.sheetGrabber, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderText}>
              <Text style={[styles.sheetTitle, { color: colors.text, fontSize: 20 * scale }]}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.sheetSubtitle, { color: colors.textSecondary, fontSize: 12 * scale }]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={10}
              style={[styles.sheetClose, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.sheetBody}>
            <CountryPicker
              onboarding
              selectedCode={selectedCode}
              onSelect={onSelect}
              searchPlaceholder={searchPlaceholder}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1, minHeight: 0 },
  frame: { alignSelf: 'center', overflow: 'hidden', position: 'relative' },
  frameMobile: { flex: 1, width: '100%' },
  accent: { height: 7, width: '100%' },
  watermark: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    height: 95,
    position: 'relative',
  },
  headerRight: { position: 'absolute', right: 24, top: 15 },
  headerLogo: { position: 'absolute', left: 0, right: 0, top: 1, alignItems: 'center' },
  backButton: {
    position: 'absolute',
    left: 24,
    top: 15,
    width: 36,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: { fontFamily: fonts.medium, textAlign: 'center' },
  scrollContent: { flexGrow: 1 },
  content: { flexGrow: 1, paddingHorizontal: 28 },
  footer: { paddingHorizontal: 30, paddingBottom: 43, alignItems: 'center' },
  footerLine: { width: 28, height: 1 },
  footerText: { fontFamily: fonts.bold, letterSpacing: 0.6, textAlign: 'center', marginTop: 20 },
  progressWrap: { gap: 14 },
  progressLabel: { fontFamily: fonts.bold, letterSpacing: 1.4 },
  progressTrack: { height: 5, width: '100%', borderRadius: 3, overflow: 'hidden' },
  progressActive: { height: '100%', borderRadius: 3 },
  eyebrow: { fontFamily: fonts.bold, letterSpacing: 1.4 },
  heading: { fontFamily: fonts.bold },
  description: { fontFamily: fonts.regular },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: { fontFamily: fonts.bold, textAlign: 'center' },
  fieldGroup: { gap: 4 },
  fieldLabel: { fontFamily: fonts.bold, letterSpacing: 1.3 },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  input: { flex: 1, fontFamily: fonts.regular, paddingVertical: 0, minHeight: 22 },
  rightAction: { paddingLeft: 10, paddingVertical: 6 },
  rightActionText: { fontFamily: fonts.bold, letterSpacing: 0.3 },
  phoneShell: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  countryCodeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 16,
    paddingRight: 10,
  },
  countryCodeButtonDetailed: {
    width: 166,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 10,
  },
  countryFlag: { lineHeight: 24 },
  countryDial: { fontFamily: fonts.regular },
  detailedCountryText: { flex: 1, marginLeft: 16, minWidth: 0 },
  detailedCountryName: { fontFamily: fonts.bold, lineHeight: 20 },
  phoneDivider: { width: 1, height: 24 },
  phoneDividerDetailed: { width: 1, height: 40 },
  phoneInput: { flex: 1, fontFamily: fonts.regular, paddingVertical: 0, minHeight: 22 },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: { flex: 1, fontFamily: fonts.medium, lineHeight: 18 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end' },
  sheetDismiss: { flex: 1 },
  sheetPanel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 8,
  },
  sheetGrabber: { width: 44, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sheetHeaderText: { flex: 1, gap: 4 },
  sheetTitle: { fontFamily: fonts.bold },
  sheetSubtitle: { fontFamily: fonts.regular, lineHeight: 18 },
  sheetClose: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { flex: 1, minHeight: 0, paddingHorizontal: 20, paddingBottom: 4 },
});
