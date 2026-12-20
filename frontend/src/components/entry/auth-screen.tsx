import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EntryBanner,
  EntryButton,
  EntryHeading,
  EntryProgress,
  EntryScreen,
  EntrySheet,
  EntryTextField,
  PhoneInputRow,
  useEntryScale,
} from '@/components/entry/entry-layout';
import { fonts, useEntryColors } from '@/constants/theme';
import { COUNTRIES, findCountry } from '@/data/countries';
import { usePreferences } from '@/hooks/use-preferences';
import { useTranslation } from '@/hooks/use-translation';
import { isSessionRevoked, loginAccount, recoverAccount, registerAccount } from '@/lib/api';
import { selectAccountCountry, syncAccountCountry } from '@/lib/account-country';
import {
  applyEntitlementPreference,
  normalizeEntitlement,
  syncAccountEntitlement,
} from '@/lib/account-entitlement';
import { clearSession, readSession, saveSession, type AppSession } from '@/lib/session';
import {
  dateOfBirthError,
  formatDateOfBirthInput,
  inputPhoneNumber,
  MIN_NEW_PASSWORD_LENGTH,
  MIN_SIGN_IN_PASSWORD_LENGTH,
  parseDateOfBirth,
  passwordError,
  phoneNumberError,
} from '@/lib/entry-validation';
import type { Country } from '@/types';

type AuthStage = 'login' | 'register' | 'recover' | 'reset' | 'recovered';
type FieldName = 'fullName' | 'dob' | 'phone' | 'password' | 'confirm';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function AuthScreen() {
  const router = useRouter();
  const colors = useEntryColors();
  const { country: countryParam, mode: initialMode } = useLocalSearchParams<{
    country?: string;
    mode?: string;
  }>();
  const { preferences } = usePreferences();
  const { t } = useTranslation();
  const scale = useEntryScale();

  const [stage, setStage] = useState<AuthStage>(() =>
    initialMode === 'recover' ? 'recover' : initialMode === 'register' ? 'register' : 'login',
  );
  const [country, setCountry] = useState<Country | null>(
    () => findCountry(countryParam ?? preferences.countryCode) ?? COUNTRIES[0],
  );
  const [countryOpen, setCountryOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [localNumber, setLocalNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [recoveryDob, setRecoveryDob] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<FieldName | null>(null);
  const [completionMessage, setCompletionMessage] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const submitting = useRef(false);

  useEffect(() => {
    if (initialMode === 'recover') setStage('recover');
    else if (initialMode === 'register') setStage('register');
    else if (initialMode === 'login') setStage('login');
  }, [initialMode]);

  const clearFeedback = () => {
    if (error) setError('');
    if (invalidField) setInvalidField(null);
  };

  const fail = (field: FieldName, message: string) => {
    setInvalidField(field);
    setError(message);
  };

  const changeStage = (next: AuthStage) => {
    setStage(next);
    setError('');
    setInvalidField(null);
    setCompletionMessage('');
    setPassword('');
    setConfirmPassword('');
    setPasswordVisible(false);
    if (next !== 'login') setResetNotice('');
    if (next === 'login' || next === 'register' || next === 'recover') setDateOfBirth('');
  };

  const finishAuthentication = async (session: AppSession, isRegistration: boolean) => {
    await saveSession(session);
    let countrySynced = true;
    try {
      if (isRegistration) {
        await selectAccountCountry(country?.code ?? COUNTRIES[0].code, true);
      } else {
        await syncAccountCountry(session, true);
      }
    } catch {
      countrySynced = false;
    }

    let entitlement = normalizeEntitlement(session.user.entitlement);
    try {
      entitlement = await syncAccountEntitlement(session);
    } catch {
      // Keep the entitlement carried by the session if the account plan cannot be refreshed.
    }
    try {
      await applyEntitlementPreference(entitlement);
    } catch {
      // The current presentation remains usable if preferences cannot be written.
    }
    if (!countrySynced) {
      setCompletionMessage(
        'You are signed in, but your country preference could not sync. It will be retried when you are online.',
      );
      return;
    }
    router.replace('/chat');
  };

  const submit = async () => {
    if (submitting.current) return;
    setError('');
    setInvalidField(null);
    setCompletionMessage('');

    if (stage === 'login') {
      const phoneProblem = phoneNumberError(country, localNumber);
      if (phoneProblem) return fail('phone', phoneProblem);
      const passwordProblem = passwordError(password, MIN_SIGN_IN_PASSWORD_LENGTH);
      if (passwordProblem) return fail('password', passwordProblem);
      const phoneNumber = inputPhoneNumber(country!, localNumber);
      submitting.current = true;
      setBusy(true);
      try {
        await finishAuthentication(await loginAccount(phoneNumber, password), false);
      } catch (requestError) {
        setError(errorMessage(requestError, 'PADI could not sign you in. Please try again.'));
      } finally {
        submitting.current = false;
        setBusy(false);
      }
      return;
    }

    if (stage === 'register') {
      if (!fullName.trim()) return fail('fullName', 'Enter your full name.');
      if (Array.from(fullName.trim()).length > 120) {
        return fail('fullName', 'Enter a shorter name (120 characters or fewer).');
      }
      const dobProblem = dateOfBirthError(dateOfBirth);
      if (dobProblem) return fail('dob', dobProblem);
      const date = parseDateOfBirth(dateOfBirth)!;
      const phoneProblem = phoneNumberError(country, localNumber);
      if (phoneProblem) return fail('phone', phoneProblem);
      const passwordProblem = passwordError(password, MIN_NEW_PASSWORD_LENGTH);
      if (passwordProblem) return fail('password', passwordProblem);
      const phoneNumber = inputPhoneNumber(country!, localNumber);
      submitting.current = true;
      setBusy(true);
      try {
        const session = await registerAccount({
          full_name: fullName.trim(),
          date_of_birth: date,
          phone_number: phoneNumber,
          password,
        });
        await finishAuthentication(session, true);
      } catch (requestError) {
        setError(errorMessage(requestError, 'PADI could not create your account. Please try again.'));
      } finally {
        submitting.current = false;
        setBusy(false);
      }
      return;
    }

    if (stage === 'recover') {
      const phoneProblem = phoneNumberError(country, localNumber);
      if (phoneProblem) return fail('phone', phoneProblem);
      const dobProblem = dateOfBirthError(dateOfBirth);
      if (dobProblem) return fail('dob', dobProblem);
      setRecoveryPhone(inputPhoneNumber(country!, localNumber));
      setRecoveryDob(parseDateOfBirth(dateOfBirth)!);
      setError('');
      setInvalidField(null);
      setPassword('');
      setConfirmPassword('');
      setPasswordVisible(false);
      setStage('reset');
      return;
    }

    if (stage === 'reset') {
      const passwordProblem = passwordError(password, MIN_NEW_PASSWORD_LENGTH);
      if (passwordProblem) return fail('password', passwordProblem);
      if (password !== confirmPassword) return fail('confirm', 'Your passwords do not match.');
      submitting.current = true;
      setBusy(true);
      try {
        await recoverAccount({
          phone_number: recoveryPhone,
          date_of_birth: recoveryDob,
          password,
        });
        try {
          const session = await readSession();
          if (
            session &&
            (await isSessionRevoked(session.token)) &&
            (await readSession())?.token === session.token
          ) {
            await clearSession();
          }
        } catch {
          // The password is reset; signing in again will use the new password.
        }
        setPassword('');
        setConfirmPassword('');
        setPasswordVisible(false);
        setStage('recovered');
      } catch (requestError) {
        setError(errorMessage(requestError, 'PADI could not reset your password. Please try again.'));
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    }
  };

  const handleBack = () => {
    if (stage === 'register') {
      router.replace(countryParam ? '/onboarding/country' : '/onboarding/welcome');
      return;
    }
    if (stage === 'recover') {
      changeStage('login');
      return;
    }
    if (stage === 'reset') {
      setStage('recover');
      setError('');
      setInvalidField(null);
      setPassword('');
      setConfirmPassword('');
      setPasswordVisible(false);
      return;
    }
    if (stage === 'recovered') {
      backToSignIn();
      return;
    }
    if (countryParam) {
      router.replace('/onboarding/country');
      return;
    }
    if (preferences.onboarded) {
      router.replace('/chat');
      return;
    }
    router.replace('/onboarding/welcome');
  };

  const backToSignIn = () => {
    setStage('login');
    setError('');
    setInvalidField(null);
    setCompletionMessage('');
    setPassword('');
    setConfirmPassword('');
    setPasswordVisible(false);
    setResetNotice('Your password has been reset. Sign in with your new password.');
  };

  const backLabel =
    stage === 'register'
      ? countryParam
        ? 'Back to country selection'
        : 'Back to welcome page'
      : stage === 'recover' || stage === 'recovered'
        ? 'Back to sign in'
        : stage === 'reset'
          ? 'Back to recovery details'
          : countryParam
            ? 'Back to country selection'
            : preferences.onboarded
              ? 'Back to chat'
              : 'Back to welcome page';

  const contentPaddingBottom =
    stage === 'register' ? 44 : stage === 'login' ? 34 : stage === 'recover' ? 82 : 56;

  const passwordToggle = {
    label: passwordVisible ? 'Hide' : 'Show',
    accessibilityLabel: passwordVisible ? 'Hide password' : 'Show password',
    onPress: () => setPasswordVisible((value) => !value),
  };

  return (
    <>
      <EntryScreen
        onBack={handleBack}
        backLabel={backLabel}
        contentStyle={{ paddingBottom: contentPaddingBottom }}>
        {stage === 'login' ? (
          <>
            <EntryProgress label="WELCOME BACK" />
            <View style={styles.headingWrap}>
              <EntryHeading
                title={'Good to see you\nagain.'}
                description={'Sign in and pick up right where you left off.'}
                titleSize={34}
                titleLineHeight={41}
                descriptionSize={14}
                descriptionLineHeight={20}
                descriptionGap={20}
              />
            </View>
            {resetNotice ? (
              <View style={styles.noticeWrap}>
                <EntryBanner kind="success" message={resetNotice} />
              </View>
            ) : null}
            <View style={styles.loginForm}>
              <PhoneInputRow
                country={country}
                onPressCountry={() => setCountryOpen(true)}
                value={localNumber}
                onChangeText={(value) => {
                  setLocalNumber(value);
                  clearFeedback();
                }}
                accessibilityLabel="Phone number"
                height={54}
                radius={13}
                error={invalidField === 'phone'}
                editable={!busy}
                returnKeyType="next"
              />
              <View style={styles.loginPasswordField}>
                <EntryTextField
                  label="PASSWORD"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearFeedback();
                  }}
                  placeholder="Enter your password"
                  accessibilityLabel="Password"
                  secureTextEntry={!passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  height={54}
                  radius={13}
                  error={invalidField === 'password'}
                  editable={!busy}
                  returnKeyType="go"
                  onSubmitEditing={() => void submit()}
                  rightAction={passwordToggle}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Forgot password?"
                disabled={busy}
                onPress={() => changeStage('recover')}
                style={styles.forgot}>
                <Text
                  style={[
                    styles.forgotText,
                    { color: colors.link, fontSize: 12 * scale, lineHeight: 16 * scale },
                  ]}>
                  Forgot password?
                </Text>
              </Pressable>
              {error ? (
                <View style={styles.formBanner}>
                  <EntryBanner kind="error" message={error} />
                </View>
              ) : null}
              {completionMessage ? (
                <View style={styles.formBanner}>
                  <EntryBanner kind="info" message={completionMessage} />
                </View>
              ) : null}
            </View>
            <View style={styles.spacer} />
            {completionMessage ? (
              <EntryButton
                title="Continue to PADI"
                onPress={() => router.replace('/chat')}
                style={styles.actionButton}
              />
            ) : (
              <EntryButton
                title="Sign in"
                onPress={() => void submit()}
                busy={busy}
                style={styles.actionButton}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create an account"
              disabled={busy}
              onPress={() => changeStage('register')}
              style={styles.switchMode}>
              <Text style={[styles.switchText, { color: colors.link, fontSize: 12 * scale }]}>
                New to PADI?  Create an account
              </Text>
            </Pressable>
            <Text
              style={[
                styles.securityNote,
                { color: colors.footer, fontSize: 11 * scale, lineHeight: 16 * scale },
              ]}>
              Your conversations stay connected to your account.
            </Text>
          </>
        ) : null}

        {stage === 'register' ? (
          <>
            <EntryProgress label="CREATE YOUR ACCOUNT" />
            <View style={styles.registerHeadingWrap}>
              <EntryHeading
                title={'Let’s get to know\neach other.'}
                description={'A few details and you’ll be ready to meet PADI.'}
                titleSize={30}
                titleLineHeight={36}
                descriptionSize={12.5}
                descriptionLineHeight={18}
                descriptionGap={14}
              />
            </View>
            <View style={styles.registerForm}>
              <EntryTextField
                label="FULL NAME"
                value={fullName}
                onChangeText={(value) => {
                  setFullName(value);
                  clearFeedback();
                }}
                placeholder="Enter your full name"
                accessibilityLabel="Full name"
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                height={46}
                radius={13}
                error={invalidField === 'fullName'}
                editable={!busy}
              />
              <EntryTextField
                label="DATE OF BIRTH"
                value={dateOfBirth}
                onChangeText={(value) => {
                  setDateOfBirth(formatDateOfBirthInput(value));
                  clearFeedback();
                }}
                placeholder="DD / MM / YYYY"
                accessibilityLabel="Date of birth"
                autoComplete="birthdate-full"
                textContentType="birthdate"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                returnKeyType="next"
                height={46}
                radius={13}
                error={invalidField === 'dob'}
                editable={!busy}
              />
              <PhoneInputRow
                country={country}
                onPressCountry={() => setCountryOpen(true)}
                value={localNumber}
                onChangeText={(value) => {
                  setLocalNumber(value);
                  clearFeedback();
                }}
                accessibilityLabel="Phone number"
                height={46}
                radius={13}
                error={invalidField === 'phone'}
                editable={!busy}
                returnKeyType="next"
              />
              <View>
                <EntryTextField
                  label="PASSWORD"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearFeedback();
                  }}
                  placeholder="Create a password"
                  accessibilityLabel="Password"
                  secureTextEntry={!passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  height={46}
                  radius={13}
                  error={invalidField === 'password'}
                  editable={!busy}
                  returnKeyType="done"
                  onSubmitEditing={() => void submit()}
                  rightAction={passwordToggle}
                />
                <Text
                  style={[
                    styles.guidance,
                    { color: colors.textSecondary, fontSize: 10.5 * scale, lineHeight: 14 * scale },
                  ]}>
                  Use at least 8 characters.
                </Text>
              </View>
            </View>
            {error ? (
              <View style={styles.formBanner}>
                <EntryBanner kind="error" message={error} />
              </View>
            ) : null}
            {completionMessage ? (
              <View style={styles.formBanner}>
                <EntryBanner kind="info" message={completionMessage} />
              </View>
            ) : null}
            <View style={styles.spacer} />
            {completionMessage ? (
              <EntryButton
                title="Continue to PADI"
                onPress={() => router.replace('/chat')}
                style={styles.actionButton}
              />
            ) : (
              <EntryButton
                title="Create account"
                onPress={() => void submit()}
                busy={busy}
                style={styles.actionButton}
              />
            )}
            <Text
              style={[
                styles.terms,
                { color: colors.footer, fontSize: 10.5 * scale, lineHeight: 14 * scale },
              ]}>
              By continuing, you agree to PADI’s{'\n'}Terms and Privacy Policy.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              disabled={busy}
              onPress={() => changeStage('login')}
              style={[styles.switchMode, styles.registerSwitchMode]}>
              <Text style={[styles.switchText, { color: colors.link, fontSize: 12 * scale }]}>
                Already have an account?  Sign in
              </Text>
            </Pressable>
          </>
        ) : null}

        {stage === 'recover' ? (
          <>
            <View style={styles.recoveryHeadingWrap}>
              <EntryHeading
                title={'Forgot your\npassword?'}
                description={"No worries. Let's help you get back\ninto your PADI account."}
                titleSize={34}
                titleLineHeight={41}
                descriptionSize={14}
                descriptionLineHeight={22}
                descriptionGap={18}
              />
            </View>
            <View style={styles.recoveryForm}>
              <PhoneInputRow
                label="Phone number"
                country={country}
                onPressCountry={() => setCountryOpen(true)}
                value={localNumber}
                onChangeText={(value) => {
                  setLocalNumber(value);
                  clearFeedback();
                }}
                accessibilityLabel="Phone number"
                variant="detailed"
                labelGap={12}
                inputFontSize={15}
                height={76}
                radius={16}
                error={invalidField === 'phone'}
                editable={!busy}
                returnKeyType="next"
              />
              <View style={styles.recoveryDobField}>
                <EntryTextField
                  label="DATE OF BIRTH"
                  value={dateOfBirth}
                  onChangeText={(value) => {
                    setDateOfBirth(formatDateOfBirthInput(value));
                    clearFeedback();
                  }}
                  placeholder="DD / MM / YYYY"
                  accessibilityLabel="Date of birth"
                  autoComplete="birthdate-full"
                  textContentType="birthdate"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  returnKeyType="done"
                  onSubmitEditing={() => void submit()}
                  height={54}
                  radius={13}
                  error={invalidField === 'dob'}
                  editable={!busy}
                />
              </View>
              {error ? (
                <View style={styles.formBanner}>
                  <EntryBanner kind="error" message={error} />
                </View>
              ) : null}
            </View>
            <View style={styles.spacer} />
            <EntryButton
              title="Continue"
              onPress={() => void submit()}
              busy={busy}
              style={styles.actionButton}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              disabled={busy}
              onPress={() => changeStage('login')}
              style={styles.switchMode}>
              <Text style={[styles.switchText, { color: colors.link, fontSize: 12 * scale }]}>
                Remember your password?  Sign in
              </Text>
            </Pressable>
          </>
        ) : null}

        {stage === 'reset' ? (
          <>
            <EntryProgress label="RESET PASSWORD" />
            <View style={styles.resetHeadingWrap}>
              <EntryHeading
                title={'Choose a new\npassword.'}
                description="Use at least 8 characters. You’ll sign in with this password from now on."
                titleSize={30}
                titleLineHeight={36}
                descriptionSize={13}
                descriptionLineHeight={21}
                descriptionGap={14}
              />
            </View>
            <View style={styles.resetForm}>
              <View>
                <EntryTextField
                  label="NEW PASSWORD"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearFeedback();
                  }}
                  placeholder="Create a new password"
                  accessibilityLabel="New password"
                  secureTextEntry={!passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  height={54}
                  radius={13}
                  error={invalidField === 'password'}
                  editable={!busy}
                  returnKeyType="next"
                  rightAction={passwordToggle}
                />
                <Text
                  style={[
                    styles.guidance,
                    { color: colors.textSecondary, fontSize: 10.5 * scale, lineHeight: 14 * scale },
                  ]}>
                  Use at least 8 characters.
                </Text>
              </View>
              <EntryTextField
                label="CONFIRM PASSWORD"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  clearFeedback();
                }}
                placeholder="Re-enter your new password"
                accessibilityLabel="Confirm password"
                secureTextEntry={!passwordVisible}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                height={54}
                radius={13}
                error={invalidField === 'confirm'}
                editable={!busy}
                returnKeyType="done"
                onSubmitEditing={() => void submit()}
              />
              {error ? (
                <View style={styles.formBanner}>
                  <EntryBanner kind="error" message={error} />
                </View>
              ) : null}
            </View>
            <View style={styles.spacer} />
            <EntryButton
              title="Reset password"
              onPress={() => void submit()}
              busy={busy}
              style={styles.actionButton}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to sign in"
              disabled={busy}
              onPress={() => changeStage('login')}
              style={styles.switchMode}>
              <Text style={[styles.switchText, { color: colors.link, fontSize: 12 * scale }]}>
                Back to sign in
              </Text>
            </Pressable>
          </>
        ) : null}

        {stage === 'recovered' ? (
          <>
            <EntryProgress label="PASSWORD UPDATED" />
            <View style={styles.resetHeadingWrap}>
              <EntryHeading
                title="You’re all set."
                description="Your password has been reset. Sign in with your new password."
                titleSize={30}
                titleLineHeight={36}
                descriptionSize={13}
                descriptionLineHeight={21}
                descriptionGap={14}
              />
            </View>
            <View style={styles.recoveredBanner}>
              <EntryBanner
                kind="success"
                message="Your password has been reset. Sign in with your new password."
              />
            </View>
            <View style={styles.spacer} />
            <EntryButton
              title="Back to sign in"
              onPress={backToSignIn}
              style={styles.actionButton}
            />
          </>
        ) : null}
      </EntryScreen>

      <EntrySheet
        visible={countryOpen}
        title="Choose country code"
        subtitle="Your phone number will be combined with this dialing code."
        onClose={() => setCountryOpen(false)}
        selectedCode={country?.code ?? null}
        onSelect={(selected) => {
          setCountry(selected);
          setCountryOpen(false);
        }}
        searchPlaceholder={t('onboarding.country.search')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headingWrap: { marginTop: 14 },
  registerHeadingWrap: { marginTop: 10 },
  recoveryHeadingWrap: { marginTop: 44 },
  resetHeadingWrap: { marginTop: 22 },
  noticeWrap: { marginTop: 14 },
  loginForm: { marginTop: 40 },
  loginPasswordField: { marginTop: 28 },
  registerForm: { marginTop: 22, gap: 12 },
  recoveryForm: { marginTop: 76 },
  recoveryDobField: { marginTop: 16 },
  resetForm: { marginTop: 24, gap: 16 },
  recoveredBanner: { marginTop: 24 },
  formBanner: { marginTop: 12 },
  spacer: { flexGrow: 1, minHeight: 16 },
  forgot: { alignSelf: 'flex-end', height: 18, justifyContent: 'center', marginTop: 14 },
  forgotText: { fontFamily: fonts.bold },
  actionButton: { height: 58, borderRadius: 18 },
  guidance: { fontFamily: fonts.regular, marginTop: 6 },
  terms: { fontFamily: fonts.regular, textAlign: 'center', marginTop: 12 },
  switchMode: {
    alignSelf: 'center',
    minHeight: 18,
    justifyContent: 'center',
    marginTop: 22,
  },
  registerSwitchMode: { marginTop: 20 },
  switchText: { fontFamily: fonts.bold, textAlign: 'center' },
  securityNote: { fontFamily: fonts.regular, textAlign: 'center', marginTop: 30, minHeight: 18 },
});
