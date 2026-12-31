import { AppState } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { CardType, GamePhase, getGameRules, type Card } from '@ki/huedown-engine';
import { card, gameFixtures } from '@ki/huedown-store/testing';
import { App } from '../App';
import { GameScreen } from '../screens/GameScreen';
import { useGameStore } from '../store/gameStore';
import { ruleBookFor } from '../theme/ruleBooks';
import { RUTHLESS } from '../theme/ruthless';

const { setGame, currentGame, handIds } = gameFixtures(useGameStore);

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Math, 'random').mockReturnValue(0.99);
});
afterEach(() => {
  useGameStore.getState().resetGame();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe.each([
  ['Classic', 'classic'],
  ['Ruthless', RUTHLESS],
])('the %s book', (_, game) => {
  const book = ruleBookFor(game);
  const rules = getGameRules(game);
  const rows = book.topics
    .find(({ title }) => title === 'The cards')!
    .blocks.flatMap((block) => (typeof block === 'object' && 'cards' in block ? [block] : []));

  it('explains every kind of card in the deck, and no others', () => {
    const kinds = (cards: Card[]) => [...new Set(cards.map(({ type }) => type))].sort();
    expect(kinds(rows.flatMap(({ cards }) => cards))).toEqual(kinds(rules.buildDeck()));
  });

  it('has the right points for every card', () => {
    for (const { cards, points } of rows) {
      for (const shown of cards) {
        if (shown.type === CardType.Number) expect(points).toBeUndefined();
        else expect([shown.type, points]).toEqual([shown.type, rules.cardPoints(shown)]);
      }
    }
  });

  it('has a different title for every topic', () => {
    const titles = book.topics.map(({ title }) => title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe('from Home', () => {
  const openBook = async (book: string) => {
    await render(<App />);
    await press('How to play');
    await press(book);
  };

  it.each([
    ['Classic rules', 'Catch!', 'Ghosts'],
    ['Ruthless rules', 'Ghosts', 'Catch!'],
  ])('opens the %s, and goes back', async (book, topic, otherTopic) => {
    await openBook(book);
    expect(screen.getByRole('header', { name: book })).toBeOnTheScreen();
    expect(button(topic)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: otherTopic })).toBeNull();

    const back = button('Back');
    await fireEvent.press(back);
    await fireEvent.press(back);
    expect(screen.getByRole('header', { name: 'How to play' })).toBeOnTheScreen();
    await press('Back');
    expect(button('Huedown Classic')).toBeOnTheScreen();
  });

  it('opens and closes topics one by one, with the short version open first', async () => {
    await openBook('Ruthless rules');
    expect(button('In a hurry?')).toBeExpanded();
    expect(button('Shield')).toBeCollapsed();

    await press('Shield');
    expect(button('Shield')).toBeExpanded();
    expect(button('In a hurry?')).toBeExpanded();
    expect(
      screen.getByLabelText(
        'Example: 10 cards are coming, and the color is blue. BLUE 6 blocks 6. 4 are left.',
      ),
    ).toBeOnTheScreen();

    await press('Shield');
    expect(button('Shield')).toBeCollapsed();
    expect(screen.queryByLabelText(/^Example/)).toBeNull();
  });

  it.each(['Classic rules', 'Ruthless rules'])('can show every topic of the %s', async (book) => {
    await openBook(book);
    const topics = within(screen.getByTestId('rule-book')).getAllByRole('button');
    for (const topic of topics.slice(1)) await fireEvent.press(topic);
    for (const topic of topics) expect(topic).toBeExpanded();
    expect(screen.getAllByText(/50 points$/).length).toBeGreaterThan(0);
  });
});

describe('during a game', () => {
  const blues = [card('b1', 'BLUE', 1), card('b2', 'BLUE', 2)];
  const play = async (mine: Card[], game?: string) => {
    jest.spyOn(AppState, 'addEventListener');
    setGame({
      opponents: 'ai',
      hands: [mine, blues],
      game,
      state: game && {
        gameData: { debt: [0, 0], ghosts: [false, false], penalty: null, hasDrawn: false },
      },
    } as Parameters<typeof setGame>[0]);
    const props = { navigation: { popToTop: jest.fn() } };
    await render(<GameScreen {...(props as unknown as React.ComponentProps<typeof GameScreen>)} />);
  };
  const changeAppState = (state: 'active' | 'background') => {
    const { calls } = jest.mocked(AppState.addEventListener).mock;
    return act(async () => calls.at(-1)![1](state));
  };
  const twoReds = [card('r9', 'RED', 9), card('r8', 'RED', 8)];

  it.each([
    [undefined, 'Classic rules'],
    [RUTHLESS, 'Ruthless rules'],
  ])('opens the book of the game being played (%s)', async (game, title) => {
    await play([...twoReds, ...blues], game);
    await press('Rules');
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    await press('Back to the game');
    expect(screen.queryByRole('header', { name: title })).toBeNull();
    expect(handIds(0)).toHaveLength(4);
  });

  it('does not open over the scores or the color picker', async () => {
    const isBookOpen = () => screen.queryByTestId('rule-book') !== null;
    await play([card('r9', 'RED', 9), card('w', null, 'WILD')]);
    const rulesButton = button('Rules');
    await press('Wild Wild');
    await fireEvent.press(rulesButton);
    expect(isBookOpen()).toBe(false);
    // Any sooner, and Cancel counts as the second half of a double tap
    await pass(400);
    await press('Cancel');
    await fireEvent.press(rulesButton);
    expect(isBookOpen()).toBe(true);
    await press('Back to the game');

    await act(async () =>
      useGameStore.setState({
        gameState: { ...currentGame(), phase: GamePhase.RoundEnd, roundWinner: 0 },
      }),
    );
    await fireEvent.press(rulesButton);
    expect(isBookOpen()).toBe(false);
  });

  it('stops the computer players until the book is closed', async () => {
    await play([...twoReds, card('g1', 'GREEN', 1)]);
    await press('RED 9');
    await press('Rules');
    await pass(60_000);
    expect(currentGame().currentPlayerIndex).toBe(1);
    await press('Back to the game');
    await pass(1000);
    expect(currentGame().currentPlayerIndex).toBe(0);
  });

  it('stops the Huedown countdown, also when the person leaves the app and comes back', async () => {
    await play(twoReds);
    await press('RED 9');
    await pass(2000);
    await press('Rules');
    await changeAppState('background');
    await changeAppState('active');
    await pass(60_000);
    expect(handIds(0)).toEqual(['r8']);

    await press('Back to the game');
    await pass(1900);
    expect(handIds(0)).toEqual(['r8']);
    await pass(200);
    expect(handIds(0)).toHaveLength(3);
  });

  it('keeps a message until the book is closed', async () => {
    await play([...twoReds, ...blues.map((b) => ({ ...b, id: `my-${b.id}` }))]);
    await press('BLUE 1');
    await press('Rules');
    await pass(60_000);
    await press('Back to the game');
    const status = () => screen.getByTestId('status').props.children;
    expect(status()).toBe("You can't play that card");
    await pass(2000);
    expect(status()).toBe('Your turn!');
  });
});
