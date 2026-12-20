import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { PadiResponse } from '@/components/chat/padi-response';
import { fonts, radius, spacing, useChatDesign } from '@/constants/theme';
import { VISUALS } from '@/data/visuals';
import { usePreferences } from '@/hooks/use-preferences';
import { formatClock } from '@/lib/date';
import type { Message, ResponseRating, VisualBlock } from '@/types';

type Props = {
  message: Message;
  author: string;
  feedbackLabels?: Record<ResponseRating, string>;
  feedbackSaving?: boolean;
  onFeedback?: (messageID: string, rating: ResponseRating) => void;
  onRetry?: (messageID: string) => void;
  retrying?: boolean;
};

/** One message in the conversation. PADI on the start side, the user on the end side. */
export const MessageBubble = memo(function MessageBubble({
  message,
  feedbackLabels,
  feedbackSaving = false,
  onFeedback,
  onRetry,
  retrying = false,
}: Props) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const isUser = message.role === 'user';

  if (message.pending) {
    const hasText = message.text.trim().length > 0;
    return (
      <View style={styles.rowStart}>
        <PadiLabel />
        {hasText ? (
          <PadiResponse text={message.text} />
        ) : (
          <TypingBubble />
        )}
        <GeneratingStatus />
      </View>
    );
  }

  if (isUser) {
    const failed = message.failed === true;
    const bubbleStyle = [
      styles.userBubble,
      {
        backgroundColor: design.userBubble.background,
        borderColor: design.userBubble.border,
        borderWidth: design.userBubble.gradient ? 1 : 0,
      },
    ];
    const body = (
      <Text
        selectable
        style={[
          styles.userText,
          {
            color: design.userBubble.text,
            fontSize: 12.6 * scale,
            lineHeight: 19.6 * scale,
          },
        ]}>
        {message.text}
      </Text>
    );

    return (
      <View style={styles.rowEnd}>
        {design.userBubble.gradient ? (
          <LinearGradient
            colors={design.userBubble.gradient as unknown as readonly [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={bubbleStyle}>
            {body}
          </LinearGradient>
        ) : (
          <View style={bubbleStyle}>{body}</View>
        )}

        <Text
          style={[
            styles.userMeta,
            {
              color: failed ? design.error.text : design.userBubble.timestamp,
              fontSize: 9.6 * scale,
            },
          ]}>
          {formatClock(message.createdAt)} · {failed ? 'Not delivered' : 'Delivered'}
        </Text>

        {failed && message.error ? (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: design.error.background, borderColor: design.error.border },
            ]}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={14} color={design.error.text} />
              <Text
                accessibilityRole="alert"
                style={[styles.errorText, { color: design.error.text, fontSize: 11 * scale }]}>
                {message.error}
              </Text>
            </View>
            {onRetry ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry message"
                accessibilityState={{ disabled: retrying, busy: retrying }}
                disabled={retrying}
                onPress={() => onRetry(message.id)}
                style={({ pressed }) => [
                  styles.retryButton,
                  {
                    backgroundColor: design.nav.activePill,
                    borderColor: design.nav.activePillBorder ?? design.nav.activePill,
                    opacity: retrying ? 0.55 : pressed ? 0.8 : 1,
                  },
                ]}>
                <Ionicons name="refresh" size={13} color={design.nav.activeText} />
                <Text style={[styles.retryLabel, { color: design.nav.activeText, fontSize: 10.5 * scale }]}>
                  {retrying ? 'Retrying…' : 'Retry'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.rowStart}>
      <PadiLabel />
      <PadiResponse text={message.text} />

      {message.partial ? (
        <View
          style={[
            styles.errorBox,
            styles.partialBox,
            { backgroundColor: design.error.background, borderColor: design.error.border },
          ]}>
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle-outline" size={14} color={design.error.text} />
            <Text
              accessibilityRole="alert"
              style={[styles.errorText, { color: design.error.text, fontSize: 11 * scale }]}>
              {message.error ?? 'PADI’s response was interrupted.'}
            </Text>
          </View>
          {onRetry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry response"
              accessibilityState={{ disabled: retrying, busy: retrying }}
              disabled={retrying}
              onPress={() => onRetry(message.id)}
              style={({ pressed }) => [
                styles.retryButton,
                {
                  backgroundColor: design.nav.activePill,
                  borderColor: design.nav.activePillBorder ?? design.nav.activePill,
                  opacity: retrying ? 0.55 : pressed ? 0.8 : 1,
                },
              ]}>
              <Ionicons name="refresh" size={13} color={design.nav.activeText} />
              <Text style={[styles.retryLabel, { color: design.nav.activeText, fontSize: 10.5 * scale }]}>
                {retrying ? 'Retrying…' : 'Retry response'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {message.visual ? <VisualBlockView block={message.visual} /> : null}

      <View style={styles.padiMetaRow}>
        <Text style={[styles.padiMeta, { color: design.padi.timestamp, fontSize: 9.6 * scale }]}>
          {formatClock(message.createdAt)}
        </Text>
        {message.backendChat && feedbackLabels && onFeedback ? (
          <View style={styles.feedbackRow} accessibilityLabel="Rate PADI's reply">
            {([
              ['helpful', 'thumbs-up-outline'],
              ['not_helpful', 'thumbs-down-outline'],
              ['liked_humour', 'happy-outline'],
              ['unwanted_humour', 'alert-circle-outline'],
            ] as const).map(([rating, icon]) => {
              const selected = message.responseFeedback === rating;
              return (
                <Pressable
                  key={rating}
                  accessibilityRole="button"
                  accessibilityLabel={feedbackLabels[rating]}
                  accessibilityState={{ selected, disabled: feedbackSaving }}
                  disabled={feedbackSaving}
                  onPress={() => onFeedback(message.id, rating)}
                  hitSlop={4}
                  style={({ pressed }) => [
                    styles.feedbackButton,
                    {
                      borderColor: selected ? design.padi.label : design.padi.border,
                      backgroundColor: selected ? design.padi.accent + '22' : 'transparent',
                      opacity: feedbackSaving ? 0.5 : pressed ? 0.65 : 1,
                    },
                  ]}>
                  <Ionicons
                    name={icon}
                    size={13}
                    color={selected ? design.padi.label : design.padi.timestamp}
                  />
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
});

function PadiLabel() {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  return (
    <View style={styles.padiLabelRow}>
      <Ionicons name="star" size={12} color={design.padi.accent} />
      <Text
        style={[
          styles.padiLabel,
          { color: design.padi.label, fontSize: 9.2 * scale },
        ]}>
        {design.premium ? 'PADI · THOUGHTFUL REPLY' : 'PADI'}
      </Text>
    </View>
  );
}

function TypingBubble() {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const content = (
    <>
      <View style={styles.dots}>
        {[0.45, 0.72, 1].map((opacity) => (
          <View
            key={opacity}
            style={[
              styles.dot,
              { backgroundColor: design.typing.dot, opacity },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.typingLabel, { color: design.typing.text, fontSize: 11.3 * scale }]}>
        {design.premium ? 'PADI is crafting a reply…' : 'PADI is typing…'}
      </Text>
    </>
  );

  if (design.padi.gradient) {
    return (
      <LinearGradient
        accessibilityLabel="PADI is typing"
        colors={design.padi.gradient as unknown as readonly [string, string]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={[styles.typingBubble, { borderColor: design.padi.border }]}>
        {content}
      </LinearGradient>
    );
  }

  return (
    <View
      accessibilityLabel="PADI is typing"
      style={[
        styles.typingBubble,
        { backgroundColor: design.padi.background, borderColor: design.padi.border },
      ]}>
      {content}
    </View>
  );
}

function GeneratingStatus() {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (preferences.reduceMotion) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.4, duration: 650, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [preferences.reduceMotion, pulse]);

  return (
    <View style={styles.generatingRow} accessibilityLiveRegion="polite">
      <Animated.View style={{ opacity: pulse }}>
        <Ionicons name="star" size={12} color={design.padi.accent} />
      </Animated.View>
      <Text style={[styles.generatingText, { color: design.typing.text, fontSize: 10 * scale }]}>
        {design.premium ? 'Generating a thoughtful response' : 'Generating a warm, thoughtful reply'}
      </Text>
    </View>
  );
}

/** Rich content PADI can show inside a conversation. */
function VisualBlockView({ block }: { block: VisualBlock }) {
  const design = useChatDesign();
  const { preferences } = usePreferences();
  const scale = preferences.textScale ?? 1;
  const cardStyle = {
    backgroundColor: design.card.background,
    borderColor: design.card.border,
  };
  const titleSize = 13 * scale;
  const captionSize = 11.5 * scale;
  const bodySize = 12.4 * scale;

  if (block.type === 'image') {
    const source = VISUALS[block.imageUrl];
    return (
      <View style={[styles.visualCard, cardStyle]}>
        {source ? (
          <Image
            source={source}
            style={[styles.visualImage, { aspectRatio: block.aspectRatio ?? 1.6 }]}
            contentFit="cover"
            accessibilityLabel={block.title}
            transition={200}
          />
        ) : null}
        <View style={styles.visualBody}>
          <Text style={[styles.visualTitle, { color: design.card.title, fontSize: titleSize }]}>
            {block.title}
          </Text>
          <Text style={[styles.visualCaption, { color: design.card.muted, fontSize: captionSize }]}>
            {block.caption}
          </Text>
        </View>
      </View>
    );
  }

  if (block.type === 'steps') {
    return (
      <View style={[styles.visualCard, cardStyle]}>
        <View style={styles.visualBody}>
          <Text style={[styles.visualTitle, { color: design.card.title, fontSize: titleSize }]}>
            {block.title}
          </Text>
          {block.caption ? (
            <Text style={[styles.visualCaption, { color: design.card.muted, fontSize: captionSize }]}>
              {block.caption}
            </Text>
          ) : null}
          <View style={styles.stepList}>
            {block.steps.map((step, index) => (
              <View key={step.title} style={styles.stepRow}>
                <View style={[styles.stepIndex, { backgroundColor: design.card.iconTile }]}>
                  <Text style={[styles.stepIndexText, { color: design.card.icon, fontSize: 10 * scale }]}>
                    {index + 1}
                  </Text>
                </View>
                <View style={styles.stepText}>
                  <Text style={[styles.stepTitle, { color: design.card.title, fontSize: bodySize }]}>
                    {step.title.replace(/^\d+\.\s*/, '')}
                  </Text>
                  <Text style={[styles.stepDetail, { color: design.card.muted, fontSize: captionSize }]}>
                    {step.detail}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }

  if (block.type === 'list') {
    return (
      <View style={[styles.visualCard, cardStyle]}>
        <View style={styles.visualBody}>
          <Text style={[styles.visualTitle, { color: design.card.title, fontSize: titleSize }]}>
            {block.title}
          </Text>
          {block.caption ? (
            <Text style={[styles.visualCaption, { color: design.card.muted, fontSize: captionSize }]}>
              {block.caption}
            </Text>
          ) : null}
          <View style={styles.stepList}>
            {block.items.map((item) => (
              <View key={item} style={styles.bulletRow}>
                <View style={[styles.bullet, { backgroundColor: design.padi.accent }]} />
                <Text style={[styles.bulletText, { color: design.card.title, fontSize: bodySize }]}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.visualCard, cardStyle]}>
      <View style={styles.visualBody}>
        <Text style={[styles.visualTitle, { color: design.card.title, fontSize: titleSize }]}>
          {block.title}
        </Text>
        <View style={styles.diagramRow}>
          {block.nodes.map((node, index) => (
            <View key={node.label} style={styles.diagramNode}>
              <View
                style={[
                  styles.diagramCircle,
                  { backgroundColor: design.card.iconTile, borderColor: design.card.icon },
                ]}>
                <Text style={[styles.diagramLabel, { color: design.card.icon, fontSize: 10 * scale }]}>
                  {node.label}
                </Text>
              </View>
              {index < block.nodes.length - 1 ? (
                <Ionicons name="arrow-forward" size={14} color={design.card.muted} />
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowStart: { alignSelf: 'flex-start', width: '100%', gap: 6 },
  rowEnd: { alignSelf: 'flex-end', alignItems: 'flex-end', maxWidth: '80%', gap: 4 },
  userBubble: {
    borderRadius: 20,
    borderBottomRightRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    maxWidth: '100%',
  },
  userText: { fontFamily: fonts.medium },
  userMeta: {
    fontFamily: fonts.medium,
    paddingHorizontal: 4,
    marginTop: 1,
    textAlign: 'right',
  },
  padiLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 3,
  },
  padiLabel: {
    fontFamily: fonts.semibold,
    letterSpacing: 0.8,
  },
  padiMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
    minHeight: 24,
  },
  padiMeta: { fontFamily: fonts.medium },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  feedbackButton: {
    width: 25,
    height: 25,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    alignSelf: 'flex-start',
    borderRadius: 20,
    borderTopLeftRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 7, marginRight: 4 },
  dot: { width: 7.2, height: 7.2, borderRadius: 3.6 },
  typingLabel: { fontFamily: fonts.medium },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 3,
    paddingTop: 2,
  },
  generatingText: { fontFamily: fonts.regular },
  errorBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 9,
    gap: 8,
    marginTop: 2,
    maxWidth: '100%',
  },
  partialBox: { alignSelf: 'stretch' },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  errorText: { flex: 1, fontFamily: fonts.medium, lineHeight: 16 },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 28,
  },
  retryLabel: { fontFamily: fonts.semibold },
  visualCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  visualImage: { width: '100%', backgroundColor: '#1a1212' },
  visualBody: { padding: spacing.md, gap: spacing.xs },
  visualTitle: { fontFamily: fonts.heading },
  visualCaption: { fontFamily: fonts.regular, lineHeight: 17 },
  stepList: { gap: spacing.sm, marginTop: spacing.xs },
  stepRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  stepIndex: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndexText: { fontFamily: fonts.semibold },
  stepText: { flex: 1, gap: 1 },
  stepTitle: { fontFamily: fonts.semibold },
  stepDetail: { fontFamily: fonts.regular, lineHeight: 19 },
  bulletRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  bulletText: { flex: 1, fontFamily: fonts.regular, lineHeight: 19 },
  diagramRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  diagramNode: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  diagramCircle: {
    minWidth: 54,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  diagramLabel: { fontFamily: fonts.semibold },
});
