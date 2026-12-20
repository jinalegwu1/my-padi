import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { MarkdownMessage } from '@/components/chat/markdown-message';
import { useChatDesign } from '@/constants/theme';
import { isStructuredResponse } from '@/lib/padi-format';

/**
 * PADI's reply surface. Standard replies stay in a calm bubble; premium
 * structured answers become an elegant response card with a gold accent bar.
 */
export const PadiResponse = memo(function PadiResponse({ text }: { text: string }) {
  const design = useChatDesign();
  const structured = useMemo(() => isStructuredResponse(text), [text]);

  if (design.premium) {
    const gradient = design.padi.gradient ?? [design.padi.background, design.padi.background];

    if (structured) {
      return (
        <LinearGradient
          testID="padi-response-card"
          colors={gradient as unknown as readonly [string, string]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.premiumCard,
            { borderColor: design.padi.border },
            design.padi.shadow,
          ]}>
          <View style={[styles.accentBar, { backgroundColor: design.padi.accent }]} />
          <View style={styles.cardContent}>
            <MarkdownMessage text={text} />
          </View>
        </LinearGradient>
      );
    }

    return (
      <LinearGradient
        testID="padi-response-bubble"
        colors={gradient as unknown as readonly [string, string]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.premiumBubble,
          { borderColor: design.padi.border },
          design.padi.shadow,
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
          backgroundColor: design.padi.background,
          borderColor: design.padi.border,
        },
        design.padi.shadow,
      ]}>
      <MarkdownMessage text={text} />
    </View>
  );
});

const styles = StyleSheet.create({
  standardBubble: {
    borderRadius: 22,
    borderTopLeftRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  standardStructured: {
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  premiumBubble: {
    borderRadius: 22,
    borderTopLeftRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  premiumCard: {
    borderRadius: 22,
    borderTopLeftRadius: 6,
    borderWidth: 1,
    paddingLeft: 27,
    paddingRight: 18,
    paddingVertical: 16,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  accentBar: {
    position: 'absolute',
    left: 12,
    top: 18,
    bottom: 18,
    width: 3,
    borderRadius: 1.5,
  },
  cardContent: { flexShrink: 1, minWidth: 0 },
});
