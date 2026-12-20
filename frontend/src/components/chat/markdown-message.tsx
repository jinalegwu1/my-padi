import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Markdown, { MarkdownIt, type RenderRules } from 'react-native-markdown-display';

import { fonts, radius, spacing, usePadiPresentation } from '@/constants/theme';

// Keep replies as native text. Image content uses the app's existing visual
// blocks rather than loading model-generated remote image URLs.
const parser = new MarkdownIt({ html: false, breaks: true, linkify: true }).disable('image');

const rules: RenderRules = {
  text: (node, _children, _parents, styles, inheritedStyles = {}) => (
    <Text key={node.key} selectable style={[inheritedStyles, styles.text]}>
      {node.content}
    </Text>
  ),
  strong: (node, children, parent, styles) => {
    const inHeading = parent.some(item => /^heading[1-6]$/.test(item.type));
    return (
      <Text key={node.key} style={inHeading ? styles.headingStrong : styles.strong}>
        {children}
      </Text>
    );
  },
  code_block: (node, _children, _parents, styles, inheritedStyles = {}) => {
    let content = node.content;
    if (typeof content === 'string' && content.endsWith('\n')) content = content.slice(0, -1);
    return (
      <Text key={node.key} selectable style={[inheritedStyles, styles.code_block]}>
        {content}
      </Text>
    );
  },
  fence: (node, _children, _parents, styles, inheritedStyles = {}) => {
    let content = node.content;
    if (typeof content === 'string' && content.endsWith('\n')) content = content.slice(0, -1);
    return (
      <Text key={node.key} selectable style={[inheritedStyles, styles.fence]}>
        {content}
      </Text>
    );
  },
  paragraph: (node, children, parent, styles) => {
    const inList = parent.some(item => item.type === 'list_item');
    const inQuote = parent.some(item => item.type === 'blockquote');
    return (
      <View
        key={node.key}
        style={[
          styles._VIEW_SAFE_paragraph,
          inList && styles._VIEW_SAFE_paragraphInList,
          inQuote && styles._VIEW_SAFE_paragraphInQuote,
        ]}>
        {children}
      </View>
    );
  },
};

export const MarkdownMessage = memo(function MarkdownMessage({ text }: { text: string }) {
  const presentation = usePadiPresentation();
  const scale = presentation.textScale ?? 1;
  const type = {
    heading: 17 * scale,
    subheading: 15.5 * scale,
    body: 13.2 * scale,
    bodySmall: 12 * scale,
    caption: 11.2 * scale,
    micro: 10.2 * scale,
    lineHeight: (size: number) => Math.round(size * 1.48),
    lineHeightTight: (size: number) => Math.round(size * 1.25),
    lineHeightRelaxed: (size: number) => Math.round(size * 1.56),
  };

  const markdownStyle = useMemo(() => {
    const bodySize = type.body;
    const bodyLineHeight = type.lineHeightRelaxed(bodySize);
    const headingBase = {
      fontFamily: fonts.heading,
      fontWeight: 'normal' as const,
      color: presentation.heading,
    };
    const heading1Size = Math.round(type.heading * 1.12);
    const heading2Size = type.heading;
    const heading3Size = type.subheading;
    const codeBlock = {
      color: presentation.text,
      backgroundColor: presentation.codeBackground,
      borderColor: presentation.codeBorder,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: radius.sm,
      fontFamily: fonts.mono,
      fontSize: type.bodySmall,
      lineHeight: type.lineHeightRelaxed(type.bodySmall),
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      marginVertical: spacing.sm,
    };

    return {
      body: {
        color: presentation.text,
        fontFamily: fonts.regular,
        fontSize: bodySize,
        lineHeight: bodyLineHeight,
        flexShrink: 1,
        minWidth: 0,
      },
      paragraph: {
        marginTop: 0,
        marginBottom: spacing.md,
        flexWrap: 'wrap' as const,
        flexDirection: 'row' as const,
        alignItems: 'flex-start' as const,
        justifyContent: 'flex-start' as const,
        width: '100%' as const,
      },
      paragraphInList: {
        marginTop: 0,
        marginBottom: 2,
        width: '100%' as const,
      },
      paragraphInQuote: {
        marginTop: 0,
        marginBottom: 6,
        width: '100%' as const,
      },
      heading1: {
        ...headingBase,
        fontSize: heading1Size,
        lineHeight: type.lineHeightTight(heading1Size),
        marginTop: spacing.md,
        marginBottom: spacing.sm,
      },
      heading2: {
        ...headingBase,
        fontSize: heading2Size,
        lineHeight: type.lineHeightTight(heading2Size),
        marginTop: spacing.md,
        marginBottom: spacing.sm,
      },
      heading3: {
        ...headingBase,
        fontSize: heading3Size,
        lineHeight: type.lineHeightTight(heading3Size),
        marginTop: spacing.md,
        marginBottom: spacing.xs,
      },
      heading4: {
        ...headingBase,
        fontSize: bodySize,
        lineHeight: type.lineHeightTight(bodySize),
        marginTop: spacing.sm,
        marginBottom: spacing.xs,
      },
      heading5: {
        ...headingBase,
        fontSize: type.bodySmall,
        lineHeight: type.lineHeightTight(type.bodySmall),
        marginTop: spacing.sm,
        marginBottom: spacing.xxs,
      },
      heading6: {
        ...headingBase,
        fontSize: type.caption,
        lineHeight: type.lineHeightTight(type.caption),
        marginTop: spacing.sm,
        marginBottom: spacing.xxs,
      },
      strong: {
        fontFamily: fonts.semibold,
        fontWeight: 'normal' as const,
        color: presentation.emphasis,
      },
      headingStrong: {
        fontFamily: fonts.heading,
        fontWeight: 'normal' as const,
        color: presentation.heading,
      },
      em: {
        fontFamily: fonts.italic,
        fontStyle: 'normal' as const,
      },
      s: {
        textDecorationLine: 'line-through' as const,
        color: presentation.muted,
      },
      hr: {
        backgroundColor: presentation.border,
        height: StyleSheet.hairlineWidth,
        marginVertical: spacing.md,
      },
      blockquote: {
        backgroundColor: presentation.quoteBackground,
        borderLeftWidth: 3,
        borderLeftColor: presentation.quoteBorder,
        borderRadius: radius.sm,
        marginVertical: spacing.sm,
        marginLeft: 0,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
      },
      bullet_list: {
        marginVertical: spacing.xs,
        paddingLeft: 0,
      },
      ordered_list: {
        marginVertical: spacing.xs,
        paddingLeft: 0,
      },
      list_item: {
        flexDirection: 'row' as const,
        justifyContent: 'flex-start' as const,
        alignItems: 'flex-start' as const,
        marginVertical: 3,
      },
      bullet_list_icon: {
        marginLeft: 2,
        marginRight: spacing.sm,
        minWidth: 8,
        color: presentation.accent,
        fontFamily: fonts.semibold,
        fontSize: bodySize,
        lineHeight: bodyLineHeight,
      },
      ordered_list_icon: {
        marginLeft: 0,
        marginRight: spacing.sm,
        minWidth: 20,
        color: presentation.accent,
        fontFamily: fonts.semibold,
        fontSize: bodySize,
        lineHeight: bodyLineHeight,
      },
      bullet_list_content: { flex: 1, minWidth: 0 },
      ordered_list_content: { flex: 1, minWidth: 0 },
      code_inline: {
        color: presentation.text,
        backgroundColor: presentation.codeBackground,
        borderColor: presentation.codeBorder,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 6,
        paddingHorizontal: 5,
        paddingVertical: 1,
        fontFamily: fonts.mono,
        fontSize: type.bodySmall,
        lineHeight: type.lineHeight(type.bodySmall),
      },
      code_block: codeBlock,
      fence: codeBlock,
      table: {
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: presentation.codeBorder,
        borderRadius: radius.sm,
        overflow: 'hidden' as const,
        marginVertical: spacing.sm,
      },
      thead: { backgroundColor: presentation.codeBackground },
      tbody: {},
      th: {
        flex: 1,
        minWidth: 84,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        fontFamily: fonts.semibold,
        color: presentation.heading,
      },
      td: {
        flex: 1,
        minWidth: 84,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
      },
      tr: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: presentation.codeBorder,
        flexDirection: 'row' as const,
        alignItems: 'stretch' as const,
      },
      link: {
        color: presentation.link,
        textDecorationLine: 'underline' as const,
      },
      blocklink: {
        flex: 1,
        borderColor: presentation.link,
        borderBottomWidth: 1,
      },
    };
  }, [presentation, scale]);

  return (
    <Markdown
      markdownit={parser}
      rules={rules}
      onLinkPress={(url) => /^https?:\/\//i.test(url)}
      style={markdownStyle}>
      {text}
    </Markdown>
  );
});
