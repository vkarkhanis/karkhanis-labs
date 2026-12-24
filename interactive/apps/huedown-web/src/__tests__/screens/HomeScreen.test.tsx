import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomeScreen } from '../../screens/HomeScreen';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('HomeScreen', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it('renders the Huedown title', () => {
    render(
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>,
    );
    expect(screen.getAllByText('Huedown').length).toBeGreaterThan(0);
  });

  it('renders the studio name', () => {
    render(
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('KARKHANIS INTERACTIVE')).toBeDefined();
  });

  it('renders New Game button', () => {
    render(
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('New Game')).toBeDefined();
  });

  it('navigates to /lobby when New Game clicked', () => {
    render(
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('New Game'));
    expect(mockNavigate).toHaveBeenCalledWith('/lobby');
  });

  it('renders version number', () => {
    render(
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('v0.0.1')).toBeDefined();
  });
});
