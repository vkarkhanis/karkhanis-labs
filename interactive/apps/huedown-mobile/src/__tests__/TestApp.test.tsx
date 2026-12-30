import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { TestApp } from '../dev/TestApp';
import { AI_FORGET_CHANCE, useGameStore } from '../store/gameStore';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('TestApp', () => {
  it('opens the app, then every card, then the app again', async () => {
    await render(<TestApp />);
    expect(screen.getByRole('button', { name: 'Huedown Classic' })).toBeOnTheScreen();

    await press('All cards');
    // 52 coloured and 2 wild cards, 6 only in Ruthless, and 6 samples of each state.
    expect(screen.getAllByTestId('card-face')).toHaveLength(54 + 6 + 12);
    expect(screen.getAllByTestId('playable-ring')).toHaveLength(6);
    expect(screen.getByTestId('card-back')).toBeOnTheScreen();

    await press('Back to the app');
    expect(screen.getByRole('button', { name: 'Huedown Classic' })).toBeOnTheScreen();
  });

  it('opens a game with ten players and 20 cards, and Quit returns to the app', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _text, buttons) => {
      buttons!.find((button) => button.text === 'Quit')!.onPress!();
    });
    await render(<TestApp />);
    await press('Big hand');
    expect(screen.getAllByTestId('seat')).toHaveLength(9);
    expect(screen.getByText('Asha: 20 cards')).toBeOnTheScreen();

    await press('Quit');
    expect(screen.getByRole('button', { name: 'Huedown Classic' })).toBeOnTheScreen();
  });

  it('opens a game whose computer players always forget to call Huedown', async () => {
    jest.useFakeTimers();
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _text, buttons) => {
      buttons!.find((button) => button.text === 'Quit')!.onPress!();
    });
    await render(<TestApp />);
    await press('Catch');
    await press('RED 1');
    await act(async () => void jest.advanceTimersByTime(1000));
    expect(screen.getByRole('button', { name: 'Catch Computer 1' })).toBeOnTheScreen();

    await press('Quit');
    expect(useGameStore.getState().aiForgetChance).toBe(AI_FORGET_CHANCE);
    jest.useRealTimers();
  });

  it.each([
    ['Penalty', 'penalty-panel'],
    ['Big penalty', 'penalty-panel'],
    ['Nearly a ghost', 'hand'],
    ['Last player', 'hand'],
    ['Bounty', 'crown'],
    ['Comeback', 'ghost'],
  ])('opens a round of Ruthless for "%s"', async (scene, testID) => {
    await render(<TestApp />);
    await press(scene);
    expect(screen.getAllByTestId(testID).length).toBeGreaterThan(0);
    expect(useGameStore.getState().gameState!.config.game).toBe('ruthless');
  });

  it('opens a game that the person can win in two cards', async () => {
    jest.useFakeTimers();
    await render(<TestApp />);
    await press('Nearly 500');
    expect(screen.getByText('Asha: 2 cards')).toBeOnTheScreen();
    expect(Object.values(useGameStore.getState().gameState!.scores)).toEqual([480, 215, 430, 0]);
    jest.useRealTimers();
  });
});
