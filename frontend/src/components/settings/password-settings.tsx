import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { Button } from '@/components/ui/button';
import { SectionHeader, SettingsGroup } from '@/components/ui/rows';
import { fonts, radius, spacing, useColors, useType } from '@/constants/theme';
import { useTranslation } from '@/hooks/use-translation';
import { MIN_PASSWORD_LENGTH, updateAccountPassword } from '@/lib/api';
import { readSession, subscribeSession, type AppSession } from '@/lib/session';

export function PasswordSettings() {
  const router = useRouter();
  const colors = useColors();
  const type = useType();
  const { t } = useTranslation();
  const [session, setSession] = useState<AppSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = () => {
      setLoading(true);
      void readSession().then(value => {
        if (active) {
          setSession(value);
          setError('');
        }
      }).catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Your sign-in status could not be loaded.');
      }).finally(() => {
        if (active) setLoading(false);
      });
    };
    load();
    const unsubscribe = subscribeSession(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const save = async () => {
    setError('');
    setMessage('');
    if (!session) {
      setError('Sign in before updating your password.');
      return;
    }
    if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
      setError(`Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmation) {
      setError('Your passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await updateAccountPassword(session.token, currentPassword, password);
      setCurrentPassword('');
      setPassword('');
      setConfirmation('');
      setMessage('Your password has been updated.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'PADI could not update your password.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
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
      <SectionHeader
        title="Account security"
        subtitle="Manage the password used to sign in with your phone number."
      />
      <SettingsGroup>
        {loading ? (
          <Text style={[styles.note, { color: colors.muted, fontSize: type.caption }]}>
            {t('common.loading')}
          </Text>
        ) : !session ? (
          <Text style={[styles.note, { color: colors.muted, fontSize: type.caption }]}>
            Sign in to set or change your password.
          </Text>
        ) : (
          <>
            <Text style={[styles.note, { color: colors.muted, fontSize: type.caption }]}>
              If you are setting your first password, leave the current password field empty.
            </Text>
            <TextInput
              accessibilityLabel="Current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Current password (optional for legacy accounts)"
              placeholderTextColor={colors.muted}
              style={inputStyle}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
            />
            <TextInput
              accessibilityLabel="New password"
              value={password}
              onChangeText={setPassword}
              placeholder={`New password (at least ${MIN_PASSWORD_LENGTH} characters)`}
              placeholderTextColor={colors.muted}
              style={inputStyle}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <TextInput
              accessibilityLabel="Confirm new password"
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder="Confirm new password"
              placeholderTextColor={colors.muted}
              style={inputStyle}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
            {error ? (
              <Text accessibilityRole="alert" style={[styles.feedback, { color: colors.danger, fontSize: type.caption }]}>
                {error}
              </Text>
            ) : null}
            {message ? (
              <Text accessibilityRole="alert" style={[styles.feedback, { color: colors.success, fontSize: type.caption }]}>
                {message}
              </Text>
            ) : null}
            <Button title="Save password" onPress={() => void save()} loading={saving} disabled={saving} />
            <Button title="Forgot password?" variant="ghost" onPress={() => router.push('/auth?mode=recover')} disabled={saving} />
          </>
        )}
        {!loading && !session && error ? (
          <Text accessibilityRole="alert" style={[styles.feedback, { color: colors.danger, fontSize: type.caption }]}>
            {error}
          </Text>
        ) : null}
      </SettingsGroup>
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.regular,
  },
  note: { fontFamily: fonts.regular, lineHeight: 19 },
  feedback: { fontFamily: fonts.medium, lineHeight: 19 },
});
