import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { ruthlessData, type Card, type RuthlessData } from '@ki/huedown-engine';
import { card, gameFixtures, type TestGame } from '@ki/huedown-store/testing';
import { GameScreen } from '../screens/GameScreen';
import { useGameStore } from '../store/gameStore';

const { setGame, currentGame, handIds } = gameFixtures(useGameStore);
const AI_TURN = 1000;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
/** Taps, after waiting so that it does not count as the second half of a double tap. */
const press = async (name: string | RegExp) => {
  await pass(400);
  await fireEvent.press(button(name));
};
const status = () => screen.getByTestId('status').props.children as string;
const panel = () => within(screen.getByTestId('penalty-panel'));
const data = () => ruthlessData(currentGame());
const sizes = () => currentGame().players.map((p) => p.hand.length);
const bigNews = () => within(screen.getByTestId('big-news'));

/** Yellow 1s, which can't be played on the red 5 or used as a Shield against red. */
const yellows = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => card(`${prefix}${i + 1}`, 'YELLOW', 1));

/** The person is player 0 and has the first turn, unless `state` says otherwise. */
async function play(
  hands: Card[][],
  changes: Partial<RuthlessData> = {},
  { state, ...game }: Partial<TestGame> = {},
) {
  setGame({
    game: 'ruthless',
    opponents: 'ai',
    hands,
    drawPile: yellows('d', 60),
    ...game,
    state: {
      gameData: {
        debt: hands.map(() => 0),
        ghosts: hands.map(() => false),
        penalty: null,
        hasDrawn: false,
        ...changes,
      },
      ...state,
    },
  });
  const props = { navigation: { popToTop: jest.fn() } } as unknown as React.ComponentProps<
    typeof GameScreen
  >;
  return render(<GameScreen {...props} />);
}

/** Changes the game as if somebody had just moved. */
const change = (changes: object) =>
  act(async () => useGameStore.setState({ gameState: { ...currentGame(), ...changes } }));

const penalty = (total: number, changes = {}) => ({
  penalty: { total, size: 2, playedBy: 1, byGhost: false, ...changes },
});

beforeEach(() => {
  jest.useFakeTimers();
  // Computer players remember to call Huedown.
  jest.spyOn(Math, 'random').mockReturnValue(0.99);
});

afterEach(() => {
  useGameStore.getState().resetGame();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('a penalty for the person', () => {
  const red6 = card('r6', 'RED', 6);

  it('shows the choices and how many cards are coming, and stops normal drawing', async () => {
    await play([[red6, ...yellows('h', 4)], yellows('a', 5), yellows('b', 6)], penalty(10));
    expect(status()).toBe('5 + 10 cards make you a ghost!');
    expect(screen.getByLabelText('Penalty: 10 cards')).toBeOnTheScreen();
    expect(panel().getByText(/you need \+2 or bigger/)).toBeOnTheScreen();
    expect(panel().getByText(/tap a red number to block some/)).toBeOnTheScreen();
    expect(panel().getByText(/1 token covers 3 cards/)).toBeOnTheScreen();
    expect(button('Draw 10 cards')).toBeOnTheScreen();
    expect(button(/^Draw pile/)).toBeDisabled();
    expect(screen.queryByText('Asha: 5 cards')).toBeNull();
  });

  it('takes the Shield, then the tokens, then draws the rest, in one move', async () => {
    await play([[red6, ...yellows('h', 4)], yellows('a', 5), yellows('b', 6)], penalty(10));
    await press('RED 6');
    expect(button('RED 6')).toBeSelected();
    expect(panel().getByText(/tap your red 6 again to undo/)).toBeOnTheScreen();
    expect(screen.getByText('−6', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(button('Draw 4 cards')).toBeOnTheScreen();
    expect(status()).toBe('Your red 6 blocks 6. 4 cards coming!');
    await fireEvent.press(button('Borrow 1 more'));
    expect(status()).toBe('Your red 6 blocks 6. 1 card coming!');
    expect(screen.getByLabelText('Borrow 1 token')).toBeOnTheScreen();

    await press('Draw 1 card');
    expect(handIds(0)).toEqual(['h1', 'h2', 'h3', 'h4', 'd1']);
    expect(data().debt).toEqual([1, 0, 0]);
    expect(currentGame().currentPlayerIndex).toBe(1);
    expect(status()).toBe('You blocked 6, borrowed 1 token and drew 1 card');
    expect(screen.queryByTestId('penalty-panel')).toBeNull();
    expect(screen.getByLabelText('You: owes 1 token')).toBeOnTheScreen();
  });

  it('lets the person change their mind about the Shield and the tokens', async () => {
    await play([[red6, ...yellows('h', 2)], yellows('a', 5)], penalty(7));
    await press('RED 6');
    await press('RED 6');
    expect(button('RED 6')).not.toBeSelected();
    expect(screen.queryByText('−6', { includeHiddenElements: true })).toBeNull();
    expect(panel().getByText(/tap a red number to block some/)).toBeOnTheScreen();
    await fireEvent.press(button('Borrow 1 more'));
    await fireEvent.press(button('Borrow 1 more'));
    expect(button('Draw 1 card')).toBeOnTheScreen();
    await fireEvent.press(button('Borrow 1 more'));
    expect(button('Draw nothing')).toBeOnTheScreen();
    expect(button('Borrow 1 more')).toBeDisabled();
    await fireEvent.press(button('Borrow 1 less'));
    expect(button('Draw 1 card')).toBeOnTheScreen();

    // Only one card is left after the Shield, so one token is enough
    await press('RED 6');
    expect(screen.getByLabelText('Borrow 1 token')).toBeOnTheScreen();
    expect(button('Draw nothing')).toBeOnTheScreen();
    expect(status()).toBe('No cards for you!');
  });

  it('can be blocked completely', async () => {
    await play([[red6, ...yellows('h', 2)], yellows('a', 5)], penalty(5));
    await press('RED 6');
    expect(panel().getByText(/no need, you blocked it all/)).toBeOnTheScreen();
    expect(status()).toBe('Your red 6 blocks all 5!');
    // It shows what it really blocks, not the number on the card
    expect(screen.getByText('−5', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Borrow 1 more' })).toBeNull();
    await press('Draw nothing');
    expect(handIds(0)).toEqual(['h1', 'h2']);
    expect(status()).toBe('You blocked 5');
  });

  it('is passed on with a draw card that is big enough', async () => {
    const hand = [card('r2', 'RED', 'DRAW_TWO'), card('b3', 'BLUE', 'DRAW_THREE')];
    await play([[...hand, ...yellows('h', 2)], yellows('a', 5)], penalty(5, { size: 3 }));
    expect(panel().getByText(/tap a glowing draw card/)).toBeOnTheScreen();
    await press('RED +2');
    expect(status()).toBe("You can't play that card");
    await press('BLUE +3');
    expect(data().penalty).toMatchObject({ total: 8, playedBy: 0 });
    expect(screen.getByLabelText('Penalty: 8 cards')).toBeOnTheScreen();
    expect(screen.queryByTestId('penalty-panel')).toBeNull();
  });

  it('is passed on with a Wild after a color is chosen', async () => {
    const wild10 = card('w10', null, 'WILD_DRAW_TEN');
    await play([[wild10, ...yellows('h', 3)], yellows('a', 5)], penalty(10, { size: 10 }));
    await press('Wild +10');
    await press('Green');
    expect(data().penalty).toMatchObject({ total: 20 });
    expect(currentGame().currentColor).toBe('GREEN');
  });

  it('asks for another +10 after a +10', async () => {
    await play([yellows('h', 3), yellows('a', 5)], penalty(10, { size: 10 }));
    expect(panel().getByText(/you need a \+10/)).toBeOnTheScreen();
    expect(panel().getByText(/you need a red number/)).toBeOnTheScreen();
  });

  it.each([
    ['ghosts', { ghosts: [true, false, false] }, yellows('h', 3), /ghosts can't borrow/],
    ['somebody with 3 tokens', { debt: [3, 0, 0] }, yellows('h', 3), /you already owe 3 tokens/],
  ])('does not lend to %s', async (_who, changes, hand, words) => {
    await play([hand, yellows('a', 5), yellows('b', 5)], { ...penalty(5), ...changes });
    expect(panel().getByText(words)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Borrow 1 more' })).toBeNull();
    await press('Draw 5 cards');
    expect(sizes()[0]).toBe(8);
  });

  it('does not lend for a last card used as a Shield', async () => {
    await play([[red6], yellows('a', 5)], penalty(10));
    await press('RED 6');
    expect(panel().getByText(/not with your last card/)).toBeOnTheScreen();
  });

  it('starts with no Shield and no tokens when the next penalty comes', async () => {
    await play([[red6, ...yellows('h', 2)], yellows('a', 5)], penalty(9));
    await press('RED 6');
    await fireEvent.press(button('Borrow 1 more'));
    await change({ gameData: { ...data(), ...penalty(9) } });
    expect(button('RED 6')).not.toBeSelected();
    expect(button('Draw 9 cards')).toBeOnTheScreen();
  });

  it('ignores the second tap on the red button', async () => {
    await play([yellows('h', 3), yellows('a', 5)], penalty(4));
    await pass(400);
    const take = button('Draw 4 cards');
    await fireEvent.press(take);
    await fireEvent.press(take);
    expect(sizes()[0]).toBe(7);
  });
});

describe('the warning about 15 cards', () => {
  it.each([
    [13, false, 'Your turn!'],
    [14, false, 'Careful! 1 more card makes you a ghost'],
    [14, true, 'Your turn!'],
  ])('comes before drawing with %i cards (already a ghost: %s)', async (count, ghost, words) => {
    const ghosts = [ghost, false, false];
    await play([yellows('h', count), yellows('a', 5), yellows('b', 5)], { ghosts });
    expect(status()).toBe(words);
  });

  it.each([
    [7, 7, {}, 'You have 7. 7 cards coming!'],
    [7, 8, {}, '7 + 8 cards make you a ghost!'],
    [14, 8, { ghosts: [true, false, false] }, 'You have 14. 8 cards coming!'],
  ])('with %i cards and a penalty of %i', async (count, total, changes, words) => {
    const hands = [yellows('h', count), yellows('a', 5), yellows('b', 5)];
    await play(hands, { ...penalty(total), ...changes });
    expect(status()).toBe(words);
  });

  it('counts the interest when a 0 is the Shield', async () => {
    const hand = [card('r0', 'RED', 0), ...yellows('h', 11)];
    await play([hand, yellows('a', 5), yellows('b', 5)], { ...penalty(2), debt: [2, 0, 0] });
    expect(status()).toBe('You have 12. 2 cards coming!');
    // 11 cards stay, 2 are interest and 2 are left of the penalty
    await press('RED 0');
    expect(status()).toBe('12 + 2 cards make you a ghost!');
    await press('Draw 2 cards');
    expect(data().ghosts[0]).toBe(true);
  });

  it.each([
    [false, '7 + 10 cards make you a ghost, and the round ends!'],
    // The ghost who sent it comes back, so there are still two players
    [true, '7 + 10 cards make you a ghost!'],
  ])('says when the round would end (sent by a ghost: %s)', async (byGhost, words) => {
    const ghosts = [false, byGhost];
    const hands = [yellows('h', 7), yellows('a', 3)];
    if (byGhost) {
      hands.push(yellows('b', 3));
      ghosts.push(false);
    }
    await play(hands, { ...penalty(10, { byGhost }), ghosts });
    expect(status()).toBe(words);
  });
});

describe('debt', () => {
  it('can be repaid instead of playing or drawing', async () => {
    await play([yellows('h', 5), yellows('a', 5)], { debt: [2, 0] });
    expect(screen.getByLabelText('You: owes 2 tokens')).toBeOnTheScreen();
    await press('Repay 1 token');
    expect(data().debt).toEqual([1, 0]);
    expect(sizes()).toEqual([5, 5]);
    expect(status()).toBe('You gave back a token');
    expect(screen.queryByRole('button', { name: 'Repay 1 token' })).toBeNull();
  });

  it('cannot be repaid after drawing', async () => {
    const drawPile = [card('r9', 'RED', 9), ...yellows('d', 9)];
    await play([yellows('h', 4), yellows('a', 5)], { debt: [1, 0] }, { drawPile });
    await press(/^Draw pile/);
    expect(button('Pass')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Repay 1 token' })).toBeNull();
  });

  it('must be repaid before the last card', async () => {
    await play([[card('r9', 'RED', 9)], yellows('a', 5)], { debt: [1, 0] });
    expect(status()).toBe('Repay before your last card');
    await press('RED 9');
    expect(status()).toBe("You can't play that card");
  });

  it.each([
    [[1, 0, 0], 'A 0 charges interest! You drew 1 card'],
    [[0, 0, 2], 'A 0 charges interest! Everybody in debt drew cards'],
  ])('charges interest when a 0 is played (%s)', async (debt, words) => {
    await play([[card('r0', 'RED', 0), ...yellows('h', 3)], yellows('a', 5), yellows('b', 5)], {
      debt,
    });
    await press('RED 0');
    expect(status()).toBe(words);
  });

  it('says nothing about a 0 when nobody is in debt', async () => {
    await play([[card('r0', 'RED', 0), ...yellows('h', 3)], yellows('a', 5)]);
    await press('RED 0');
    expect(status()).toBe('Computer 1 is thinking…');
  });
});

describe('ghosts', () => {
  it('tells the person when drawing a card turns them into one, and for how long', async () => {
    await play([yellows('h', 14), yellows('a', 5), yellows('b', 5)]);
    await press(/^Draw pile/);
    expect(bigNews().getByText('You turned into a ghost!')).toBeOnTheScreen();
    expect(bigNews().getByText(/You have 3 new cards/)).toBeOnTheScreen();
    expect(screen.getByLabelText('You: ghost')).toBeOnTheScreen();
    expect(sizes()[0]).toBe(3);
    await pass(4000);
    expect(screen.queryByTestId('big-news')).toBeNull();
  });

  it('shows a computer player who became one, and who came back because of it', async () => {
    const debt = [0, 0, 3];
    const ghosts = [false, true, false];
    const start = { ...penalty(5, { byGhost: true }), ghosts, debt };
    await play([yellows('h', 5), yellows('a', 3), yellows('b', 12)], start, {
      state: { currentPlayerIndex: 2 },
    });
    await act(async () => useGameStore.getState().specialMoveAction(2, { kind: 'takePenalty' }));
    expect(bigNews().getByText('Computer 2 turned into a ghost!')).toBeOnTheScreen();
    expect(bigNews().getByText('Computer 1 came back!')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Computer 2, 3 cards, ghost/)).toBeOnTheScreen();
  });

  it('tells the person when they come back', async () => {
    const wild5 = card('w5', null, 'WILD_DRAW_FIVE');
    await play([[wild5, ...yellows('h', 2)], yellows('a', 13), yellows('b', 5)], {
      ghosts: [true, false, false],
      debt: [0, 3, 0],
    });
    await press('Wild +5');
    await press('Green');
    expect(status()).toBe('Computer 1 is thinking…');
    await pass(AI_TURN);
    expect(bigNews().getByText('You came back!')).toBeOnTheScreen();
    expect(sizes()[0]).toBe(7);
  });
});

describe('the crown and other marks', () => {
  it('go to the right players, with words for screen readers', async () => {
    await play([yellows('h', 5), yellows('a', 3), yellows('b', 5)], {
      debt: [0, 2, 0],
      ghosts: [false, false, true],
    });
    expect(
      screen.getByLabelText('Computer 1, 3 cards, has the crown, owes 2 tokens'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Computer 2, 5 cards, ghost')).toBeOnTheScreen();
    expect(screen.getAllByTestId('token')).toHaveLength(2);
    expect(screen.getAllByTestId('crown')).toHaveLength(1);
  });

  it('can belong to the person', async () => {
    await play([yellows('h', 2), yellows('a', 3)]);
    expect(screen.getByLabelText('You: has the crown')).toBeOnTheScreen();
  });

  it('are not in Classic', async () => {
    setGame({ opponents: 'ai', hands: [yellows('h', 2), yellows('a', 3)] });
    const props = { navigation: {} } as unknown as React.ComponentProps<typeof GameScreen>;
    await render(<GameScreen {...props} />);
    expect(screen.queryByTestId('crown')).toBeNull();
    expect(screen.getByLabelText('Computer 1, 3 cards')).toBeOnTheScreen();
    expect(status()).toBe('Your turn!');
  });
});

describe('a bounty', () => {
  const question = (player: number) => ({ question: { kind: 'bounty', waitingFor: [player] } });

  it('lets the person throw away any card, also when it is not their turn', async () => {
    await play(
      [[card('b7', 'BLUE', 7), ...yellows('h', 2)], yellows('a', 5)],
      {},
      {
        state: { currentPlayerIndex: 1, ...question(0) },
      },
    );
    expect(status()).toBe('Bounty! Tap a card to throw it away');
    expect(screen.getAllByTestId('playable-card')).toHaveLength(3);
    expect(button(/^Draw pile/)).toBeDisabled();
    await press('BLUE 7');
    expect(handIds(0)).toEqual(['h1', 'h2']);
    expect(status()).toBe('You got a bounty and threw away a card');
  });

  it('gives the person time to call Huedown when one card is left', async () => {
    await play(
      [yellows('h', 1).concat(card('b7', 'BLUE', 7)), yellows('a', 5)],
      {},
      {
        state: { currentPlayerIndex: 1, ...question(0) },
      },
    );
    await press('BLUE 7');
    expect(button('Huedown!')).toBeOnTheScreen();
  });

  it('makes the person wait while a computer player chooses', async () => {
    const game = { state: question(1) };
    await play([yellows('h', 5), yellows('a', 3)], {}, game);
    await act(async () => {
      useGameStore.getState().pauseGame();
      useGameStore.getState().resumeGame();
    });
    expect(status()).toBe('Computer 1 is thinking…');
    expect(screen.queryByTestId('playable-card')).toBeNull();
    await pass(AI_TURN);
    expect(status()).toBe('Computer 1 got a bounty and threw away a card');
  });
});

describe('the end of a round', () => {
  const ghostRound = async (count: number) => {
    const others = Array.from({ length: count }, (_, i) => yellows(`c${i}-`, 5));
    const ghosts = [false, false, ...others.slice(1).map(() => true)];
    await play([yellows('h', 14), ...others], { ghosts });
    await press(/^Draw pile/);
  };

  it.each([
    [1, 'You turned into a ghost!'],
    [3, 'Everybody else is a ghost!'],
  ])('says why it ended with %i computer players', async (count, reason) => {
    await ghostRound(count);
    expect(screen.getByRole('header', { name: 'Computer 1 won' })).toBeOnTheScreen();
    expect(screen.getByTestId('reason')).toHaveTextContent(reason);
    expect(screen.queryByTestId('big-news')).toBeNull();
  });

  it('names the computer player who turned into a ghost', async () => {
    await play([yellows('h', 5), yellows('a', 14)], {}, { state: { currentPlayerIndex: 1 } });
    await act(async () => {
      useGameStore.getState().pauseGame();
      useGameStore.getState().resumeGame();
    });
    await pass(AI_TURN);
    expect(screen.getByRole('header', { name: 'You won!' })).toBeOnTheScreen();
    expect(screen.getByTestId('reason')).toHaveTextContent('Computer 1 turned into a ghost!');
  });

  it('gives no reason when somebody ran out of cards', async () => {
    await play([[card('r9', 'RED', 9)], yellows('a', 5)]);
    await press('RED 9');
    expect(screen.getByRole('header', { name: 'You won!' })).toBeOnTheScreen();
    expect(screen.queryByTestId('reason')).toBeNull();
  });

  it('clears tokens and ghosts for the next round, without news about it', async () => {
    await ghostRound(1);
    await press('Next round');
    expect(data()).toMatchObject({ debt: [0, 0], ghosts: [false, false] });
    expect(screen.queryByTestId('big-news')).toBeNull();
  });
});
