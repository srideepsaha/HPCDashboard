import { renderHook, act, waitFor } from '@testing-library/react';
import { useTheme } from '../useTheme';

describe('useTheme hook', () => {
  const matchMediaMock = (matches) => jest.fn(() => ({
    matches,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));

  let localStore;
  let getItemSpy;
  let setItemSpy;

  beforeEach(() => {
    localStore = {};
    getItemSpy = jest.fn((key) => localStore[key] ?? null);
    setItemSpy = jest.fn((key, value) => {
      localStore[key] = value;
    });

    Object.defineProperty(window, 'localStorage', {
      value: { getItem: getItemSpy, setItem: setItemSpy },
      writable: true,
      configurable: true,
    });

    Object.defineProperty(window, 'matchMedia', {
      value: matchMediaMock(false),
      writable: true,
      configurable: true,
    });

    document.documentElement.className = '';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with saved theme value and applies class', async () => {
    getItemSpy.mockReturnValue('dark');

    const { result } = renderHook(() => useTheme());

    await waitFor(() => expect(result.current.theme).toBe('dark'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('toggles theme, updates storage and DOM classes', async () => {
    const { result } = renderHook(() => useTheme());

    await waitFor(() => expect(result.current.theme).toBe('light'));

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe('dark');
    expect(setItemSpy).toHaveBeenCalledWith('theme', 'dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe('light');
    expect(setItemSpy).toHaveBeenCalledWith('theme', 'light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
