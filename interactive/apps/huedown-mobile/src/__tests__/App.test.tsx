import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { App } from '../App';
import { useGameStore } from '../store/gameStore';

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const computers = (name: string) => screen.getByRole('radio', { name });
const players = () => useGameStore.getState().gameState!.players;

async function openSetup() {
  await render(<App />);
  await press('Huedown Classic');
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  useGameStore.getState().resetGame();
  jest.useRealTimers();
});

describe('Home', () => {
  it('opens first', async () => {
    await render(<App />);
    expect(screen.getByRole('header', { name: 'Huedown' })).toBeOnTheScreen();
    expect(screen.getByText('Karkhanis Interactive')).toBeOnTheScreen();
    expect(button('Huedown Classic')).toBeOnTheScreen();
    expect(screen.queryByText('Computer players')).toBeNull();
  });

  it('opens one setup screen however fast Huedown Classic is tapped', async () => {
    await render(<App />);
    const classic = button('Huedown Classic');
    await fireEvent.press(classic);
    await fireEvent.press(classic);
    expect(screen.getAllByText('Computer players')).toHaveLength(1);

    await press('Back');
    expect(screen.queryByText('Computer players')).toBeNull();
    expect(button('Huedown Classic')).toBeOnTheScreen();
  });
});

describe('the games that are coming soon', () => {
  it.each(['Huedown Ruthless', 'Huedown Two-Face'])('%s does not open', async (game) => {
    await render(<App />);
    const soon = button(`${game}, coming soon`);
    expect(soon).toBeDisabled();
    await fireEvent.press(soon);
    expect(screen.queryByText('Computer players')).toBeNull();
  });

  it('does not include Huedown Classic', async () => {
    await render(<App />);
    expect(button('Huedown Classic')).toBeEnabled();
    expect(screen.getAllByText('Coming soon')).toHaveLength(2);
  });
});

describe('Setup', () => {
  it('starts with three computer players', async () => {
    await openSetup();
    expect(screen.getAllByRole('radio')).toHaveLength(9);
    expect(computers('3 computer players')).toBeChecked();
    await press('Start Game');
    expect(players().map((p) => p.name)).toEqual([
      'Player 1',
      'AI Player 1',
      'AI Player 2',
      'AI Player 3',
    ]);
    expect(screen.getByRole('button', { name: 'Quit' })).toBeOnTheScreen();
  });

  it.each([
    ['1 computer player', 2],
    ['9 computer players', 10],
  ])('starts a game with %s', async (choice, total) => {
    await openSetup();
    await fireEvent.press(computers(choice));
    expect(computers(choice)).toBeChecked();
    expect(computers('3 computer players')).not.toBeChecked();
    await press('Start Game');
    expect(players()).toHaveLength(total);
  });

  it.each([
    ['  Asha ', 'Asha'],
    ['   ', 'Player 1'],
    ['', 'Player 1'],
  ])('turns the name "%s" into "%s"', async (typed, name) => {
    await openSetup();
    await fireEvent.changeText(screen.getByLabelText('Your name'), typed);
    await press('Start Game');
    expect(players()[0]!.name).toBe(name);
  });

  it('limits the name to 20 letters', async () => {
    await openSetup();
    expect(screen.getByLabelText('Your name').props.maxLength).toBe(20);
  });
});

it.each([
  ['Huedown Classic', async () => {}],
  ['Back', () => press('Huedown Classic')],
  ['Start Game', () => press('Huedown Classic')],
])('shows when %s is being pressed', async (name, open) => {
  const opacity = () => StyleSheet.flatten(button(name).props.style).opacity ?? 1;
  await render(<App />);
  await open();
  expect(opacity()).toBe(1);
  await fireEvent(button(name), 'responderGrant', {
    persist: () => {},
    nativeEvent: { pageX: 0, pageY: 0 },
  });
  expect(opacity()).toBeLessThan(1);
});
