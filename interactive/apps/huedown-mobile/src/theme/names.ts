import type { Card, Player } from '@ki/huedown-engine';
import { getCardDesign } from '@ki/huedown-theme';

/** What screen readers call a card. */
export function cardName(card: Card): string {
  return `${card.color ?? 'Wild'} ${getCardDesign(card).label}`;
}

/** The engine's "AI Player 3" is "Computer 3" in the app. */
export function inAppWords(text: string): string {
  return text.replace(/^AI Player (?=\d)/, 'Computer ');
}

export function playerName(player: Player): string {
  return player.isAI ? inAppWords(player.name) : player.name;
}

export function cardCount(count: number): string {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}
