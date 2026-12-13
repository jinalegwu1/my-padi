
import type { ChatSuggestion } from '@/types';

/** Generate unique message IDs. */
let seq = 0;

export function nextId(prefix = 'm'): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}_${seq}`;
}

/** Quick-start chips shown above the composer. */
export const SUGGESTIONS: ChatSuggestion[] = [
  { id: 's1', label: 'Explain something', prompt: 'Explain photosynthesis like I’m 10 years old.', icon: 'bulb-outline' },
  { id: 's2', label: 'Bible study', prompt: 'Help me prepare a short sermon on patience.', icon: 'book-outline' },
  { id: 's3', label: 'Homework', prompt: 'My child needs help with long division.', icon: 'school-outline' },
  { id: 's4', label: 'Football', prompt: 'Who won the match last night and why?', icon: 'football-outline' },
  { id: 's5', label: 'Write for me', prompt: 'Draft a polite email asking for a deadline extension.', icon: 'create-outline' },
  { id: 's6', label: 'Tell me a joke', prompt: 'Tell me a clean joke I can share with my friends.', icon: 'happy-outline' },
  { id: 's7', label: 'Business idea', prompt: 'Help me think through a small business idea.', icon: 'briefcase-outline' },
  { id: 's8', label: 'Music & dancing', prompt: 'Suggest songs for a wedding dance practice.', icon: 'musical-notes-outline' },
];
