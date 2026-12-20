import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextStyle,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';

import { fonts, useChatDesign, useColors } from '@/constants/theme';
import { usePreferences } from '@/hooks/use-preferences';

type LeadingAction = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
};

type Props = {
  onSend: (text: string) => void | boolean | Promise<void | boolean>;
  leadingAction?: LeadingAction;
  placeholder: string;
  sendLabel: string;
  disabled?: boolean;
  clearDraft?: { text: string; token: number } | null;
};

/**
 * Approved text-only composer. Attachments are only rendered when the
 * conversation backend supports them, so no fake upload affordance is shown.
 */
export function Composer({
  onSend,
  leadingAction,
  placeholder,
  sendLabel,
  disabled,
  clearDraft,
}: Props) {
  const design = useChatDesign();
  const colors = useColors('chat');
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const draft = useRef('');
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canSend = text.trim().length > 0 && !disabled && !isSubmitting;
  const premium = design.premium;

  useEffect(() => {
    if (clearDraft && draft.current.trim() === clearDraft.text.trim()) {
      draft.current = '';
      setText('');
    }
  }, [clearDraft]);

  const changeText = (value: string) => {
    draft.current = value;
    setText(value);
  };

  const handleSend = async () => {
    const submitted = draft.current;
    if (!submitted.trim() || disabled || submitting.current) return;
    submitting.current = true;
    setIsSubmitting(true);
    try {
      const accepted = await onSend(submitted);
      if (accepted !== false && draft.current === submitted) changeText('');
    } catch {
      // The chat provider reports the failure. Keep the draft available to retry.
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    if (Platform.OS !== 'web') return;
    const key = event.nativeEvent as TextInputKeyPressEventData & {
      shiftKey?: boolean;
      isComposing?: boolean;
      keyCode?: number;
      repeat?: boolean;
    };
    if (key.key !== 'Enter' || key.shiftKey || key.isComposing || key.keyCode === 229) return;
    event.preventDefault();
    if (!key.repeat) void handleSend();
  };

  const sendContents = (
    <>
      <Ionicons
        name="arrow-up"
        size={20}
        color={canSend ? design.composer.sendIcon : design.composer.sendDisabledIcon}
      />
    </>
  );

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.field,
          premium ? styles.premiumField : styles.standardField,
          {
            backgroundColor: design.composer.surface,
            borderColor: focused ? colors.focus : design.composer.border,
          },
        ]}>
        {leadingAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={leadingAction.label}
            onPress={leadingAction.onPress}
            hitSlop={4}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: design.composer.actionBackground,
                borderColor: design.composer.actionBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Ionicons name={leadingAction.icon} size={19} color={design.composer.actionIcon} />
          </Pressable>
        ) : null}

        <TextInput
          value={text}
          onChangeText={changeText}
          placeholder={placeholder}
          placeholderTextColor={design.composer.placeholder}
          accessibilityLabel={placeholder}
          accessibilityHint={
            Platform.OS === 'web'
              ? 'Enter sends your message. Shift plus Enter starts a new line.'
              : undefined
          }
          multiline
          maxLength={2000}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyPress={handleKeyPress}
          onSubmitEditing={Platform.OS === 'web' ? undefined : handleSend}
          returnKeyType="send"
          submitBehavior={Platform.OS === 'web' ? undefined : 'submit'}
          style={[
            styles.input,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as TextStyle),
            {
              color: design.composer.inputText,
              fontSize: 13.1 * scale,
              lineHeight: 19.4 * scale,
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sendLabel}
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={handleSend}
          hitSlop={6}
          style={({ pressed }) => [
            styles.sendButton,
            {
              borderColor: canSend ? design.composer.sendBorder : design.composer.sendDisabledBackground,
              opacity: pressed ? 0.82 : 1,
            },
          ]}>
          {design.composer.sendGradient && canSend ? (
            <LinearGradient
              colors={design.composer.sendGradient as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sendFill}>
              {sendContents}
            </LinearGradient>
          ) : (
            <View
              style={[
                styles.sendFill,
                {
                  backgroundColor: canSend
                    ? design.composer.sendBackground
                    : design.composer.sendDisabledBackground,
                },
              ]}>
              {sendContents}
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    minHeight: 64,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  standardField: { borderRadius: 22 },
  premiumField: { borderRadius: 24 },
  actionButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 2,
    fontFamily: fonts.regular,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 1,
  },
  sendFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
