import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { TestApp } from '../dev/TestApp';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('TestApp', () => {
  it('opens the app, then every card, then the app again', async () => {
    await render(<TestApp />);
    expect(screen.getByRole('button', { name: 'Huedown Classic' })).toBeOnTheScreen();

    await press('All cards');
    // 52 coloured and 2 wild cards, and 6 samples of each state.
    expect(screen.getAllByTestId('card-face')).toHaveLength(54 + 12);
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
});
