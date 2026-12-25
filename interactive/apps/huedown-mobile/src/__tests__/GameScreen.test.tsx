import { Alert, BackHandler, ScrollView, type AlertButton } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import type { GameState } from '@ki/huedown-engine';
import { card, gameFixtures, type TestGame } from '@ki/huedown-store/testing';
import { GameScreen } from '../screens/GameScreen';
import { useGameStore } from '../store/gameStore';

const { setGame, currentGame, handIds } = gameFixtures(useGameStore);
const AI_TURN = 1000;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const status = () => screen.getByTestId('status').props.children as string;
const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
/** Waits until a tap no longer counts as the second half of a double tap. */
const pause = () => pass(400);
const topCard = () => currentGame().deck.discardPile.at(-1)!.id;
const handNames = () =>
  within(screen.getByTestId('hand'))
    .getAllByRole('button')
    .map((c) => c.props.accessibilityLabel);

const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];
const popToTop = jest.fn();

async function play(game: TestGame) {
  setGame({ opponents: 'ai', ...game });
  const props = { navigation: { popToTop } } as unknown as React.ComponentProps<typeof GameScreen>;
  return render(<GameScreen {...props} />);
}

beforeEach(() => {
  jest.useFakeTimers();
  popToTop.mockClear();
});

afterEach(() => {
  useGameStore.getState().resetGame();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('the table', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])(
    'seats %i computer players in turn order around the piles',
    async (count) => {
      await play({
        hands: [blues('h'), ...Array.from({ length: count }, (_, i) => blues(`a${i}`))],
      });
      // The left side is drawn from the bottom up.
      expect(screen.getByTestId('seats-left')).toHaveStyle({ flexDirection: 'column-reverse' });
      const seats = ['left', 'top', 'right'].flatMap((side) =>
        within(screen.getByTestId(`seats-${side}`))
          .queryAllByTestId('seat')
          .map((s) => s.props.accessibilityLabel),
      );
      expect(seats).toEqual(Array.from({ length: count }, (_, i) => `Computer ${i + 1}, 2 cards`));
    },
  );

  it('shows whose turn it is and how many cards everyone has', async () => {
    await play({ hands: [[card('r9', 'RED', 9), ...blues('h')], [card('b', 'BLUE', 3)]] });
    expect(status()).toBe('Your turn!');
    expect(screen.getByText('Asha: 3 cards')).toBeOnTheScreen();
    expect(screen.getByLabelText('Computer 1, 1 card')).toBeOnTheScreen();

    await press('RED 9');
    expect(status()).toBe('Computer 1 is thinking…');
    expect(screen.getByLabelText('Computer 1, 1 card, playing now')).toBeOnTheScreen();
  });

  it.each([
    ['CLOCKWISE', 'Play goes clockwise', ['right', 'left']],
    ['COUNTER_CLOCKWISE', 'Play goes counter-clockwise', ['left', 'right']],
  ])('points the arrows %s', async (direction, label, arrows) => {
    await play({
      hands: [blues('h'), blues('a')],
      state: { direction: direction as GameState['direction'] },
    });
    expect(screen.getByLabelText(label)).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^arrow-/).map((a) => a.props.testID)).toEqual(
      arrows.map((way) => `arrow-${way}`),
    );
  });

  it.each(['RED', 'YELLOW', 'GREEN', 'BLUE'])(
    'shows that %s is the color to match',
    async (color) => {
      await play({
        hands: [blues('h'), blues('a')],
        state: { currentColor: color as GameState['currentColor'] },
      });
      expect(screen.getByLabelText(`Match ${color.toLowerCase()}`)).toBeOnTheScreen();
    },
  );

  it('shows nothing when there is no game', async () => {
    const view = await play({ hands: [blues('h'), blues('a')] });
    await act(async () => useGameStore.getState().resetGame());
    expect(view.toJSON()).toBeNull();
  });
});

describe('the hand', () => {
  it('sorts by color, then kind and number, with Wild cards last', async () => {
    await play({
      hands: [
        [
          card('w', null, 'WILD'),
          card('b7', 'BLUE', 7),
          card('rs', 'RED', 'SKIP'),
          card('w4', null, 'WILD_DRAW_FOUR'),
          card('b2', 'BLUE', 2),
          card('r3', 'RED', 3),
        ],
        blues('a'),
      ],
    });
    expect(handNames()).toEqual(['RED 3', 'RED Skip', 'BLUE 2', 'BLUE 7', 'Wild Wild', 'Wild +4']);
  });

  it('plays the card that was tapped, wherever it is in the sorted row', async () => {
    await play({
      hands: [[...blues('h'), card('r9', 'RED', 9), card('r2', 'RED', 2)], blues('a')],
    });
    await press('RED 2');
    expect(topCard()).toBe('r2');
    expect(handIds(0)).toEqual(['h1', 'h2', 'r9']);
  });

  it('explains a card that cannot be played, then goes back to the turn message', async () => {
    await play({ hands: [[card('r9', 'RED', 9), ...blues('h')], blues('a')] });
    await press('BLUE 1');
    expect(status()).toBe("You can't play that card");
    expect(handIds(0)).toHaveLength(3);
    expect(topCard()).toBe('top');
    await pass(2000);
    expect(status()).toBe('Your turn!');
  });

  it('ignores the second tap of a double tap', async () => {
    // With two players a Skip gives the turn straight back, so the next card could be played too.
    await play({
      hands: [[card('rs', 'RED', 'SKIP'), card('r9', 'RED', 9), ...blues('h')], blues('a')],
    });
    await press('RED Skip');
    await press('RED 9');
    expect(topCard()).toBe('rs');
    await pause();
    await press('RED 9');
    expect(topCard()).toBe('r9');
  });

  it('does nothing while a computer player is thinking', async () => {
    await play({
      hands: [[card('r9', 'RED', 9), card('r8', 'RED', 8), ...blues('h')], blues('a')],
    });
    await press('RED 9');
    await pause();
    expect(button('RED 8')).toBeDisabled();
    expect(button(/^Draw pile/)).toBeDisabled();
    await press('RED 8');
    expect(topCard()).toBe('r9');
  });

  describe('sliding', () => {
    const scrollTo = jest.fn();
    const slidTo = () => scrollTo.mock.lastCall![0].x;

    beforeEach(() => {
      scrollTo.mockClear();
      jest
        .spyOn(ScrollView.prototype ?? {}, 'scrollTo' as never)
        .mockImplementation(scrollTo as never);
    });

    /** Eighteen cards. Only the green 9 near the middle can be played on the red 9. */
    const longHand = () =>
      play({
        hands: [
          [
            ...Array.from({ length: 9 }, (_, i) => card(`g${i}`, 'GREEN', i === 8 ? 9 : i)),
            ...Array.from({ length: 9 }, (_, i) => card(`b${i}`, 'BLUE', i)),
          ],
          blues('a'),
        ],
        discardPile: [card('top', 'RED', 9)],
        drawPile: [card('w', null, 'WILD'), card('d2', 'GREEN', 2)],
      });

    it('goes to a card that can be played, and to a card that was drawn', async () => {
      await longHand();
      const playable = slidTo();
      expect(playable).toBeGreaterThan(0);
      await press(/^Draw pile/);
      expect(slidTo()).toBeGreaterThan(playable);
    });

    it('stays where the person left it after they play a card', async () => {
      await longHand();
      await press('GREEN 9');
      scrollTo.mockClear();
      await fireEvent(screen.getByTestId('hand'), 'contentSizeChange', 800, 120);
      expect(scrollTo).not.toHaveBeenCalled();
    });
  });
});

describe('drawing', () => {
  it('ends the turn when the new card cannot be played', async () => {
    await play({ hands: [blues('h'), blues('a')] });
    await press('Draw pile, 3 cards');
    expect(handIds(0)).toEqual(['h1', 'h2', 'd1']);
    expect(currentGame().currentPlayerIndex).toBe(1);
    expect(screen.queryByRole('button', { name: 'Pass' })).toBeNull();
  });

  it('lets a person pass when the new card can be played, but not draw twice', async () => {
    await play({
      hands: [blues('h'), blues('a')],
      drawPile: [card('r7', 'RED', 7), card('d2', 'GREEN', 2)],
    });
    await press(/^Draw pile/);
    expect(status()).toBe('Play a card or pass');
    expect(button(/^Draw pile/)).toBeDisabled();
    await pause();
    await press('Pass');
    expect(handIds(0)).toEqual(['h1', 'h2', 'r7']);
    expect(currentGame().currentPlayerIndex).toBe(1);
  });
});

describe('Wild cards', () => {
  const wildHand = () => play({ hands: [[card('w', null, 'WILD'), ...blues('h')], blues('a')] });

  it('plays the card in the chosen color', async () => {
    await wildHand();
    await press('Wild Wild');
    expect(screen.getByRole('header', { name: 'Choose a color' })).toBeOnTheScreen();
    expect(topCard()).toBe('top');
    await pause();
    await press('Green');
    expect(topCard()).toBe('w');
    expect(screen.getByLabelText('Match green')).toBeOnTheScreen();
    expect(screen.queryByText('Choose a color')).toBeNull();
  });

  it('keeps the card when the choice is cancelled', async () => {
    await wildHand();
    await press('Wild Wild');
    await pause();
    await press('Cancel');
    expect(screen.queryByText('Choose a color')).toBeNull();
    expect(handIds(0)).toEqual(['w', 'h1', 'h2']);
    expect(status()).toBe('Your turn!');
  });
});

describe('the last card', () => {
  const twoCards = () =>
    play({
      hands: [
        [card('r9', 'RED', 9), card('r8', 'RED', 8)],
        [...blues('a'), ...blues('b')],
      ],
    });

  it('has a Huedown button that stops the penalty', async () => {
    await twoCards();
    expect(screen.queryByRole('button', { name: 'Huedown!' })).toBeNull();
    await press('RED 9');
    await press('Huedown!');
    expect(status()).toBe('Huedown!');
    expect(screen.queryByRole('button', { name: 'Huedown!' })).toBeNull();
    await pass(4000);
    expect(handIds(0)).toEqual(['r8']);
  });

  it('costs two cards when nobody taps it in time', async () => {
    await twoCards();
    await press('RED 9');
    await pass(4000);
    expect(handIds(0)).toHaveLength(3);
    expect(status()).toBe('Forgot to call Huedown! Draw 2 cards!');
    expect(screen.queryByRole('button', { name: 'Huedown!' })).toBeNull();
  });

  it('says when a computer player calls Huedown', async () => {
    await play({
      hands: [
        [card('r9', 'RED', 9), ...blues('h')],
        [card('r1', 'RED', 1), card('g1', 'GREEN', 7)],
      ],
    });
    await press('RED 9');
    await pass(AI_TURN);
    expect(status()).toBe('Computer 1 calls Huedown!');
  });
});

describe('the end of a round', () => {
  it('says that the person won, and Play again deals a new round', async () => {
    await play({ hands: [[card('r9', 'RED', 9)], blues('a')] });
    await press('RED 9');
    expect(screen.getByRole('header', { name: 'You won!' })).toBeOnTheScreen();

    await press('Play again');
    expect(screen.queryByText('You won!')).toBeNull();
    expect(currentGame().phase).toBe('PLAYING');
    expect(currentGame().players).toHaveLength(2);
  });

  it('says which computer player won, and Home leaves the game', async () => {
    await play({ hands: [[card('r9', 'RED', 9), ...blues('h')], [card('r1', 'RED', 1)]] });
    await press('RED 9');
    await pass(AI_TURN);
    expect(screen.getByRole('header', { name: 'Computer 1 won' })).toBeOnTheScreen();
    await press('Home');
    expect(popToTop).toHaveBeenCalledTimes(1);
  });
});

describe('leaving', () => {
  const alertButton = (text: string) => {
    const buttons = jest.mocked(Alert.alert).mock.lastCall![2] as AlertButton[];
    return buttons.find((b) => b.text === text)!;
  };

  it('asks before quitting', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await play({ hands: [blues('h'), blues('a')] });
    await press('Quit');
    expect(alertButton('Keep playing').style).toBe('cancel');
    expect(popToTop).not.toHaveBeenCalled();
    alertButton('Quit').onPress!();
    expect(popToTop).toHaveBeenCalledTimes(1);
  });

  it("asks when the phone's own Back button is used", async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const listen = jest.spyOn(BackHandler, 'addEventListener');
    await play({ hands: [blues('h'), blues('a')] });
    const onBack = listen.mock.lastCall![1];
    expect(onBack({} as never)).toBe(true);
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });

  it('ends the game, so no computer turn is left running', async () => {
    const view = await play({ hands: [[card('r9', 'RED', 9), ...blues('h')], blues('a')] });
    await press('RED 9');
    await view.unmount();
    expect(useGameStore.getState().gameState).toBeNull();
    expect(useGameStore.getState().aiThinking).toBe(false);
  });
});
