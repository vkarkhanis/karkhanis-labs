import {
  BOUNTY_DRAW,
  COMEBACK_CARDS,
  CardColor,
  CardType,
  DEBT_COVERS,
  GHOST_CARDS,
  GHOST_LIMIT,
  MAX_DEBT,
  type Card,
} from '@ki/huedown-engine';
import { HUEDOWN_TIMER_MS } from '@ki/huedown-store';
import { RUTHLESS } from './ruthless';

/** A picture from the game screen. */
export type RulePicture = 'arrow' | 'crown' | 'ghost' | 'robot' | 'shield' | 'token';

/** One part of a topic. Plain text is a paragraph. */
export type RuleBlock =
  | string
  /** Cards, what they do, and their points if they all have the same. */
  | { cards: Card[]; text: string; points?: number }
  /** An example: words and cards in one line. */
  | { example: (string | Card)[] }
  /** A name for something, and what it means. */
  | { name: string; text: string; picture?: RulePicture };

export interface RuleTopic {
  title: string;
  blocks: RuleBlock[];
}

export interface RuleBookText {
  title: string;
  topics: RuleTopic[];
}

const { Red, Yellow, Green, Blue } = CardColor;

const card = (type: CardType, color: CardColor | null = null, value: number | null = null) => ({
  id: `${color}-${type}-${value}`,
  type,
  color,
  value,
});
const number = (color: CardColor, value: number) => card(CardType.Number, color, value);

const SECONDS = HUEDOWN_TIMER_MS / 1000;

const ROUND_STARTERS = 'You start round 1. Computer 1 starts round 2, and so on.';
const DEAL = 'You play against 1 to 9 computer players. Everyone gets 7 cards.';
const CALLING = `Down to one card? Tap the big Huedown! button within ${SECONDS} seconds, before the next move. If you are too late, you draw 2 cards.`;

const SKIP_AND_REVERSE: RuleBlock[] = [
  { cards: [card(CardType.Skip, Red)], text: 'The next player misses a turn.', points: 20 },
  {
    cards: [card(CardType.Reverse, Green)],
    text: 'Reverse: play goes the other way. With 2 players, it works like a Skip.',
    points: 20,
  },
];

const ON_THE_TABLE: RuleBlock[] = [
  { name: 'Arrows', text: 'which way play goes.', picture: 'arrow' },
  { name: 'Match', text: 'the color in play.' },
  {
    name: 'Robots',
    text: 'the other players. The big number is how many cards they have.',
    picture: 'robot',
  },
  { name: 'Yellow border', text: 'whose turn it is.' },
];

const CLASSIC_BOOK: RuleBookText = {
  title: 'Classic rules',
  topics: [
    {
      title: 'In a hurry?',
      blocks: [
        'Match the color, the number or the sign. Get rid of all your cards first. Call Huedown when you have one card left. The first to 500 points wins!',
      ],
    },
    {
      title: 'Getting ready',
      blocks: [
        DEAL,
        'One card is turned over to start the pile. If it is a Skip, a Reverse or a +2, it works on the player who starts.',
        ROUND_STARTERS,
      ],
    },
    {
      title: 'Your turn',
      blocks: [
        'Play one card that has the same color, number or sign as the top card. Cards you can play have a ring.',
        "Or tap the draw pile to take one card. If the new card fits, play a card or pass. If it doesn't fit, your turn ends.",
        {
          example: [
            'The top card is',
            number(Red, 7),
            'You can play',
            number(Red, 2),
            'or',
            number(Blue, 7),
          ],
        },
      ],
    },
    {
      title: 'The cards',
      blocks: [
        { cards: [number(Blue, 5)], text: 'Numbers, 0 to 9. Worth their number.' },
        ...SKIP_AND_REVERSE,
        {
          cards: [card(CardType.DrawTwo, Yellow)],
          text: 'The next player draws 2 and misses a turn.',
          points: 20,
        },
        {
          cards: [card(CardType.Wild)],
          text: 'Play it any time. You choose the color.',
          points: 50,
        },
        {
          cards: [card(CardType.WildDrawFour)],
          text: 'You choose the color. The next player draws 4 and misses a turn. You can only play it if you have no card of the color in play.',
          points: 50,
        },
        "You can't pass on a +2 or a +4.",
      ],
    },
    { title: 'Calling Huedown', blocks: [CALLING] },
    {
      title: 'Catch!',
      blocks: [
        `Computer players sometimes forget to call. Tap Catch! within ${SECONDS} seconds, before you play or draw. They draw 2 cards.`,
      ],
    },
    {
      title: 'Points and winning',
      blocks: [
        'The first player with no cards wins the round. If the last card is a Skip, a +2 or another special card, it does nothing.',
        'The winner gets points for every card the others still hold.',
        {
          example: [
            'The others hold',
            number(Blue, 8),
            card(CardType.Skip, Red),
            card(CardType.Wild),
            '8 + 20 + 50 = 78 points',
          ],
        },
        'The first to 500 points wins the game.',
      ],
    },
    { title: 'What you see', blocks: ON_THE_TABLE },
    {
      title: 'Good to know',
      blocks: [
        'When the draw pile runs out, the cards under the top card are shuffled and used again.',
      ],
    },
  ],
};

const RUTHLESS_BOOK: RuleBookText = {
  title: 'Ruthless rules',
  topics: [
    {
      title: 'In a hurry?',
      blocks: [
        `It starts like Classic, but draw cards add up! Pass them on, block them or borrow. With ${GHOST_LIMIT} cards you turn into a ghost. The first to 500 points wins.`,
      ],
    },
    {
      title: 'Getting ready',
      blocks: [`${DEAL} The first card is always a number.`, ROUND_STARTERS],
    },
    {
      title: 'Your turn',
      blocks: [
        'Play a card with the same color, number or sign, or play any Wild card.',
        "Or draw one card. If it fits, play a card or pass. If it doesn't fit, your turn ends.",
        'If you owe a token, you can give one back instead.',
      ],
    },
    {
      title: 'The cards',
      blocks: [
        {
          cards: [number(Blue, 5)],
          text: 'Numbers, 0 to 9. Any number can be a Shield. A 0 also charges interest. Worth their number.',
        },
        ...SKIP_AND_REVERSE,
        {
          cards: [card(CardType.DrawTwo, Yellow), card(CardType.DrawThree, Blue)],
          text: '2 or 3 cards are coming for the next player.',
          points: 20,
        },
        { cards: [card(CardType.Wild)], text: 'You choose the color.', points: 50 },
        {
          cards: [card(CardType.WildDrawFive), card(CardType.WildDrawTen)],
          text: 'You choose the color, and 5 or 10 cards are coming.',
          points: 50,
        },
      ],
    },
    {
      title: 'Cards are coming!',
      blocks: [
        "When somebody plays a draw card at you, you can pass it on, use a Shield, borrow, or draw the cards. If you don't pass it on, your turn then ends.",
        'You can use a Shield, then borrow, then draw what is left.',
      ],
    },
    {
      title: 'Pass it on',
      blocks: [
        'Play a draw card of the same size or bigger, in any color. The cards add up for the next player.',
        {
          example: [
            card(CardType.DrawTwo, Red),
            'then',
            card(CardType.DrawThree, Blue),
            'then',
            card(CardType.WildDrawFive),
            'Now 10 cards are coming!',
          ],
        },
      ],
    },
    {
      title: 'Shield',
      blocks: [
        'Use one number card of the color in play. It blocks that many cards.',
        {
          example: [
            '10 cards are coming, and the color is blue.',
            number(Blue, 6),
            'blocks 6. 4 are left.',
          ],
        },
        'If your last card is a Shield and blocks everything, you win the round!',
      ],
    },
    {
      title: 'Borrow',
      blocks: [
        `Take red tokens instead of cards. Each token covers up to ${DEBT_COVERS} cards. You can owe ${MAX_DEBT} tokens at most.`,
        { example: ['7 cards are coming. You take 2 tokens, which cover 6. You draw 1.'] },
        { name: 'Give back', text: 'tap Repay 1. It takes your whole turn.' },
        {
          name: 'Interest',
          text: 'when anyone plays a 0, you draw 1 card for each token you owe.',
        },
        {
          name: 'Careful',
          text: "you can't play your last card while you owe a token. Tokens go away when the round ends.",
        },
      ],
    },
    {
      title: 'Ghosts',
      blocks: [
        `With ${GHOST_LIMIT} cards or more, you turn into a ghost. You lose your cards and tokens, and get ${GHOST_CARDS} new cards.`,
        `Ghosts still play and call Huedown. They can't borrow, wear the crown or win the round. If a ghost runs out of cards or reaches ${GHOST_LIMIT}, they get ${GHOST_CARDS} new ones.`,
        {
          name: 'Coming back',
          text: `if your draw card or your 0 pushes a player to ${GHOST_LIMIT} cards, you get ${COMEBACK_CARDS} new cards and can win again. It doesn't count if that player is already a ghost.`,
        },
      ],
    },
    {
      title: 'The crown and bounty',
      blocks: [
        'The player with the fewest cards wears the crown. If two players tie, nobody wears it.',
        `If your draw card makes the crown's player draw ${BOUNTY_DRAW} cards or more, you get a bounty: throw away any one of your cards. You can't throw away your last card.`,
      ],
    },
    {
      title: 'Calling Huedown',
      blocks: [CALLING, 'If a computer player forgets, tap Catch! in time, and they draw 2.'],
    },
    {
      title: 'Points and winning',
      blocks: [
        'You win the round if you run out of cards first, or if everybody else is a ghost.',
        'The winner gets points for every card the others still hold. The first to 500 points wins the game.',
      ],
    },
    {
      title: 'What you see',
      blocks: [
        { name: 'Crown', text: 'has the fewest cards.', picture: 'crown' },
        { name: 'Ghost', text: 'this player is a ghost.', picture: 'ghost' },
        { name: 'Red coin', text: 'owes a token.', picture: 'token' },
        {
          name: 'Shield on a card',
          text: 'this card can block. Tap it to see how many, like −6.',
          picture: 'shield',
        },
        { name: 'Big + number on the pile', text: 'how many cards are coming.' },
        ...ON_THE_TABLE,
      ],
    },
  ],
};

/** The rule book of a game, by the engine's name for it. Without one, the game is Classic. */
export function ruleBookFor(game?: string): RuleBookText {
  return game === RUTHLESS ? RUTHLESS_BOOK : CLASSIC_BOOK;
}
