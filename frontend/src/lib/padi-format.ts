const STRUCTURED_MARKDOWN = /(^|\n)\s*(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s|```|\|.+\|)/;

/**
 * Premium response cards are reserved for genuinely structured answers.
 * Short conversational replies keep the natural chat-bubble flow.
 */
export function isStructuredResponse(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (STRUCTURED_MARKDOWN.test(trimmed)) return true;
  const paragraphs = trimmed.split(/\n\s*\n/).filter(Boolean);
  return trimmed.length >= 420 && paragraphs.length >= 2;
}
