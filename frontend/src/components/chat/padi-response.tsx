import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { MarkdownMessage } from '@/components/chat/markdown-message';
import { radius, spacing, useColors, usePadiPresentation } from '@/constants/theme';
import { isStructuredResponse } from '@/lib/padi-format';

/**
 * PADI's reply surface. Standard replies stay in a calm bubble; premium
 * structured answers become an elegant response card with a gold accent bar.
 */
export const PadiResponse = memo(function PadiResponse({ text }: { text: string }) {
  const colors = useColors('chat');
  const presentation = usePadiPresentation();
  const structured = useMemo(() => isStructuredResponse(text), [text]);

  if (presentation.premium) {
    const gradient = [presentation.surface, presentation.surfaceAlt] as const;

    if (structured) {
      return (
        <LinearGradient
          testID="padi-response-card"
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.premiumCard,
            { borderColor: presentation.border },
            presentation.cardShadow,
          ]}>
          <View style={[styles.accentBar, { backgroundColor: presentation.accent }]} />
          <View style={styles.cardContent}>
            <MarkdownMessage text={text} />
          </View>
        </LinearGradient>
      );
    }

    return (
      <LinearGradient
        testID="padi-response-bubble"
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.premiumBubble,
          { borderColor: presentation.border },
          presentation.cardShadow,
        ]}>
        <MarkdownMessage text={text} />
      </LinearGradient>
    );
  }

  return (
    <View
      testID="padi-response-bubble"
      style={[
        styles.standardBubble,
        structured && styles.standardStructured,
        {
          backgroundColor: colors.padiBubble,
          borderColor: colors.border,
        },
      ]}>
      <MarkdownMessage text={text} />
    </View>
  );
});

const styles = StyleSheet.create({
  standardBubble: {
    borderRadius: radius.lg,
    borderTopStartRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md + 2,
    flexShrink: 1,
    minWidth: 0,
  },
  standardStructured: {
    paddingHorizontal: spacing.base + 2,
    paddingVertical: spacing.base,
  },
  premiumBubble: {
    borderRadius: radius.lg + 2,
    borderTopStartRadius: 6,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.base,
    flexShrink: 1,
    minWidth: 0,
  },
  premiumCard: {
    borderRadius: radius.lg + 2,
    borderTopStartRadius: 8,
    borderWidth: 1,
    paddingLeft: spacing.xl,
    paddingRight: spacing.lg,
    paddingVertical: spacing.lg,
    flexShrink: 1,
    minWidth: 0,
  },
  accentBar: {
    position: 'absolute',
    left: 10,
    top: spacing.base,
    bottom: spacing.base,
    width: 3,
    borderRadius: 2,
  },
  cardContent: { flexShrink: 1, minWidth: 0 },
});
