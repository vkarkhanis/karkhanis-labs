import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { App } from '../App';

const newGame = () => screen.getByRole('button', { name: 'New Game' });
const back = () => screen.getByRole('button', { name: 'Back' });

describe('App', () => {
  it('opens on the Home screen', async () => {
    await render(<App />);
    expect(screen.getByRole('header', { name: 'Huedown' })).toBeOnTheScreen();
    expect(screen.getByText('Karkhanis Interactive')).toBeOnTheScreen();
    expect(newGame()).toBeOnTheScreen();
    expect(screen.queryByText('Still shuffling…')).toBeNull();
  });

  it('opens the shuffling screen from New Game, and Back returns Home', async () => {
    await render(<App />);
    await fireEvent.press(newGame());
    expect(screen.getByRole('header', { name: 'Still shuffling…' })).toBeOnTheScreen();
    expect(screen.getByText('The game will be ready to play here soon.')).toBeOnTheScreen();

    await fireEvent.press(back());
    expect(screen.queryByText('Still shuffling…')).toBeNull();
    expect(newGame()).toBeOnTheScreen();
  });

  it('opens one shuffling screen however fast New Game is tapped', async () => {
    await render(<App />);
    const button = newGame();
    await fireEvent.press(button);
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(screen.getAllByText('Still shuffling…')).toHaveLength(1);

    await fireEvent.press(back());
    expect(screen.queryByText('Still shuffling…')).toBeNull();
  });

  it.each([
    ['New Game', newGame, async () => {}],
    ['Back', back, async () => void (await fireEvent.press(newGame()))],
  ])('shows when %s is being pressed', async (_name, button, open) => {
    const opacity = () => StyleSheet.flatten(button().props.style).opacity ?? 1;
    await render(<App />);
    await open();
    expect(opacity()).toBe(1);
    await fireEvent(button(), 'responderGrant', {
      persist: () => {},
      nativeEvent: { pageX: 0, pageY: 0 },
    });
    expect(opacity()).toBeLessThan(1);
  });
});
