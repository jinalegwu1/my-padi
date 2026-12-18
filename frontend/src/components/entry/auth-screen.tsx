import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { CountryPicker } from '@/components/onboarding/country-picker';
import { EntryButton, EntryDetails } from '@/components/entry/entry-layout';
import { Sheet } from '@/components/ui/sheet';
import { chatPalette, fonts, spacing, useType } from '@/constants/theme';
import { findCountry } from '@/data/countries';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { isSessionRevoked, loginAccount, MIN_PASSWORD_LENGTH, recoverAccount, registerAccount } from '@/lib/api';
import { selectAccountCountry } from '@/lib/account-country';
import { clearSession, readSession, saveSession } from '@/lib/session';
import type { Country } from '@/types';

function inputPhoneNumber(country: Country, localNumber: string): string {
  const entered = localNumber.trim();
  if (entered.startsWith('+') || entered.startsWith('00')) {
    const international = '+' + entered.replace(/^00/, '').replace(/\D/g, '');
    return international.startsWith(country.dialCode) ? international : '';
  }
  const digits = localNumber.replace(/\D/g, '').replace(/^0+/, '');
  return `${country.dialCode}${digits}`;
}

const formCopy = {
  login: { title: 'Welcome back', detail: 'Sign in with your phone number and password to chat with PADI.', action: 'Sign in' },
  register: { title: 'Create your PADI account', detail: 'Use your phone number and a password to create your account.', action: 'Create account' },
  recover: { title: 'Reset your password', detail: 'Enter the phone number and date of birth you used to create your PADI account.', action: 'Reset password' },
};
type Mode = keyof typeof formCopy;

export default function AuthScreen() {
  const router = useRouter();
  const { country: countryParam, mode: initialMode } = useLocalSearchParams<{ country?: string; mode?: string }>();
  const colors = chatPalette.light;
  const { preferences } = usePreferences();
  const type = useType();
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>(initialMode === 'recover' ? 'recover' : 'login');
  const registering = mode === 'register';
  const recovering = mode === 'recover';
  const newPassword = mode !== 'login';
  const [country, setCountry] = useState<Country | null>(() => findCountry(countryParam ?? preferences.countryCode) ?? null);
  const [countryOpen, setCountryOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [localNumber, setLocalNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [completionMessage, setCompletionMessage] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const changeMode = (next: Mode) => {
    setMode(next);
    setPassword('');
    setPasswordVisible(false);
    setConfirmPassword('');
    setDateOfBirth('');
    setError('');
    setResetNotice('');
  };

  const submit = async () => {
    if (busy) return;
    setError('');
    if (!country) {
      setError('Choose your country code to continue.');
      return;
    }
    const phoneNumber = inputPhoneNumber(country, localNumber);
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
      setError('Enter a valid phone number for the selected country code.');
      return;
    }
    if (newPassword && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) {
      setError('Enter your date of birth in YYYY-MM-DD format.');
      return;
    }
    if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
      setError(`Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (recovering) {
        await recoverAccount({
          phone_number: phoneNumber,
          date_of_birth: dateOfBirth.trim(),
          password,
        });
        changeMode('login');
        setResetNotice('Your password has been reset. Sign in with your new password.');
        try {
          const session = await readSession();
          if (session && await isSessionRevoked(session.token) && (await readSession())?.token === session.token) {
            await clearSession();
          }
        } catch {
          setResetNotice('Your password has been reset. Reopen PADI and sign in with your new password.');
        }
        return;
      }
      const session = registering
        ? await registerAccount({
            full_name: fullName.trim(),
            date_of_birth: dateOfBirth.trim(),
            phone_number: phoneNumber,
            password,
          })
        : await loginAccount(phoneNumber, password);
      await saveSession(session);
      try {
        await selectAccountCountry(country.code);
      } catch {
        setCompletionMessage('You are signed in, but your country preference could not sync. It will be retried when you are online.');
        return;
      }
      router.replace('/chat');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'PADI could not complete sign-in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const fieldStyle = [
    styles.input,
    {
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      color: colors.text,
      fontSize: type.body,
    },
  ];

  return (
    <>
     <EntryDetails
  title={formCopy[mode].title}
  description={formCopy[mode].detail}
  backLabel={
    recovering
      ? 'Back to sign in'
      : countryParam
        ? 'Back to country selection'
        : 'Back to welcome page'
  }
  onBack={() =>
    recovering
      ? changeMode('login')
      : router.replace(
          countryParam ? '/onboarding/country' : '/onboarding/welcome'
        )
  }
>
        <View style={styles.form}>
          {registering ? (
            <>
              <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>Full name</Text>
              <TextInput
                autoCapitalize="words"
                autoComplete="name"
                accessibilityLabel="Full name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Your name"
                placeholderTextColor={colors.muted}
                style={fieldStyle}
                returnKeyType="next"
              />
            </>
          ) : null}
          {newPassword ? (
            <>
              <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>Date of birth</Text>
              <TextInput
                accessibilityLabel="Date of birth"
                autoComplete="birthdate-full"
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                style={fieldStyle}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                returnKeyType="next"
              />
            </>
          ) : null}

          <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>Country code</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={country ? `${country.name}, ${country.dialCode}` : 'Choose country code'}
            onPress={() => setCountryOpen(true)}
            style={({ pressed }) => [
              styles.countryButton,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.countryValue, { color: country ? colors.text : colors.muted, fontSize: type.body }]}>
              {country ? `${country.flag}  ${country.name} (${country.dialCode})` : 'Select your country'}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.muted} />
          </Pressable>

          <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>Phone number</Text>
          <TextInput
            accessibilityLabel="Phone number"
            value={localNumber}
            onChangeText={setLocalNumber}
            placeholder="Local phone number"
            placeholderTextColor={colors.muted}
            style={fieldStyle}
            keyboardType="phone-pad"
            autoComplete="tel-national"
            textContentType="telephoneNumber"
            returnKeyType="next"
          />

          <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>{recovering ? 'New password' : 'Password'}</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              accessibilityLabel={recovering ? 'New password' : 'Password'}
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={newPassword ? `At least ${MIN_PASSWORD_LENGTH} characters` : 'Your password'}
              placeholderTextColor={colors.muted}
              style={[fieldStyle, styles.passwordInput]}
              secureTextEntry={!passwordVisible}
              autoComplete={newPassword ? 'new-password' : 'current-password'}
              textContentType={newPassword ? 'newPassword' : 'password'}
              returnKeyType={newPassword ? 'next' : 'go'}
              onSubmitEditing={() => { if (!newPassword) void submit(); }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
              onPress={() => setPasswordVisible(value => !value)}
              hitSlop={10}
              style={styles.passwordToggle}>
              <Ionicons name={passwordVisible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
          </View>

          {newPassword ? (
            <>
              <Text style={[styles.label, { color: colors.text, fontSize: type.body }]}>Confirm password</Text>
              <TextInput
                accessibilityLabel="Confirm password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Re-enter your password"
                placeholderTextColor={colors.muted}
                style={fieldStyle}
                secureTextEntry={!passwordVisible}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={() => void submit()}
              />
            </>
          ) : (
            <Pressable accessibilityRole="button" disabled={busy || !!completionMessage} onPress={() => changeMode('recover')} style={styles.forgot}>
              <Text style={[styles.switchText, { color: colors.primary, fontSize: type.caption }]}>Forgot password?</Text>
            </Pressable>
          )}

          {resetNotice ? <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: colors.text, fontSize: type.caption }]}>{resetNotice}</Text> : null}
          {error ? (
            <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger, fontSize: type.caption }]}>
              {error}
            </Text>
          ) : null}

          {completionMessage ? (
            <>
              <Text accessibilityRole="alert" style={[styles.notice, { color: colors.warning, fontSize: type.caption }]}>
                {completionMessage}
              </Text>
              <EntryButton title="Continue to PADI" onPress={() => router.replace('/chat')} />
            </>
          ) : (
            <EntryButton
              title={formCopy[mode].action}
              onPress={() => void submit()}
              busy={busy}
            />
          )}

          <Pressable
            accessibilityRole="button"
            disabled={busy || !!completionMessage}
            onPress={() => changeMode(newPassword ? 'login' : 'register')}
            style={styles.switchMode}>
            <Text style={[styles.switchText, { color: colors.muted, fontSize: type.caption }]}>
              {recovering ? '' : registering ? 'Already have an account? ' : 'New to PADI? '}
              <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>
                {newPassword ? 'Sign in' : 'Create account'}
              </Text>
            </Text>
          </Pressable>
        </View>
      </EntryDetails>

      <Sheet
        visible={countryOpen}
        title="Choose country code"
        subtitle="Your phone number will be combined with this dialing code."
        onClose={() => setCountryOpen(false)}
        scroll={false}>
        <View style={styles.picker}>
          <CountryPicker
            selectedCode={country?.code ?? null}
            onSelect={selected => {
              setCountry(selected);
              setCountryOpen(false);
            }}
            searchPlaceholder={t('onboarding.country.search')}
          />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  label: { fontFamily: fonts.semibold, marginTop: spacing.xs },
  input: { minHeight: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, paddingHorizontal: spacing.md, fontFamily: fonts.regular },
  countryButton: { minHeight: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  countryValue: { fontFamily: fonts.regular, flex: 1 },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 48 },
  passwordToggle: { position: 'absolute', right: spacing.md, padding: spacing.xs },
  forgot: { alignSelf: 'flex-end', paddingVertical: spacing.sm },
  error: { fontFamily: fonts.medium, lineHeight: 20 },
  notice: { fontFamily: fonts.medium, lineHeight: 20 },
  switchMode: { alignSelf: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  switchText: { fontFamily: fonts.regular, textAlign: 'center', textDecorationLine: 'underline' },
  picker: { height: 420 },
});
