import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Profile from '../Profile';

const clerkVisibility = { signedIn: true };

jest.mock('@clerk/clerk-react', () => ({
  useUser: jest.fn(),
  useSignIn: jest.fn(),
  useReverification: jest.fn(),
  SignedIn: ({ children }) => (clerkVisibility.signedIn ? children : null),
  SignedOut: ({ children }) => (!clerkVisibility.signedIn ? children : null),
  __setSignedIn: (value) => {
    clerkVisibility.signedIn = value;
  },
}));

jest.mock('../hooks/useTheme', () => ({
  useTheme: jest.fn(),
}));

const { useUser, useSignIn, useReverification, __setSignedIn } = require('@clerk/clerk-react');
const { useTheme } = require('../hooks/useTheme');

describe('Profile', () => {
  const mockToggleTheme = jest.fn();
  let currentUser;
  let mockSignInClient;
  let mockSetActive;

  beforeEach(() => {
    jest.clearAllMocks();
    __setSignedIn(true);

    currentUser = {
      firstName: 'Ada',
      lastName: 'Lovelace',
      username: 'ada_l',
      imageUrl: '',
      primaryEmailAddress: { emailAddress: 'ada@example.com' },
      id: 'user_123',
      lastSignInAt: '2024-03-04T05:06:07.000Z',
      createdAt: '2023-08-01T00:00:00.000Z',
      updatePassword: jest.fn().mockResolvedValue({ status: 'complete' }),
    };

    mockSignInClient = {
      create: jest.fn(),
      attemptFirstFactor: jest.fn(),
    };
    mockSetActive = jest.fn();

    useUser.mockReturnValue({ isLoaded: true, user: currentUser });
    useSignIn.mockReturnValue({ isLoaded: true, signIn: mockSignInClient, setActive: mockSetActive });
    useTheme.mockReturnValue({ theme: 'light', toggleTheme: mockToggleTheme });
    useReverification.mockImplementation((cb) => async () => cb());

    delete window.location;
    window.location = { href: 'http://localhost/profile' };
  });

  const renderProfile = () => render(<Profile />);
  const getPasswordFields = () => {
    const inputs = Array.from(document.querySelectorAll('input[type="password"]'));
    if (inputs.length < 2) {
      throw new Error('Password inputs not found');
    }
    return { newInput: inputs[0], confirmInput: inputs[1] };
  };

  it('shows basic profile details and handles nav actions', async () => {
    const user = userEvent.setup();
    renderProfile();

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('ada_l')).toBeInTheDocument();

    const emailLink = screen.getByRole('link', { name: 'ada@example.com' });
    expect(emailLink).toHaveAttribute('href', 'mailto:ada@example.com');

    expect(screen.getByText(new Date(currentUser.createdAt).toLocaleDateString())).toBeInTheDocument();
    expect(screen.getByText(new Date(currentUser.lastSignInAt).toLocaleString())).toBeInTheDocument();

    await user.click(screen.getByTitle(/toggle dark mode/i));
    expect(mockToggleTheme).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back to dashboard/i }));
    expect(window.location.href).toBe('/dashboard');
  });

  it('validates password inputs before calling update', async () => {
    const user = userEvent.setup();
    renderProfile();

    const { newInput, confirmInput } = getPasswordFields();
    const submitButton = screen.getByRole('button', { name: /update password/i });

    await user.type(newInput, 'short');
    await user.type(confirmInput, 'short');
    await user.click(submitButton);

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(currentUser.updatePassword).not.toHaveBeenCalled();

    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(newInput, 'longenough');
    await user.type(confirmInput, 'different');
    await user.click(submitButton);

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(currentUser.updatePassword).not.toHaveBeenCalled();
  });

  it('submits password changes and resets the form', async () => {
    const user = userEvent.setup();
    renderProfile();

    const { newInput, confirmInput } = getPasswordFields();
    const submitButton = screen.getByRole('button', { name: /update password/i });
    const signOutCheckbox = screen.getByRole('checkbox', { name: /sign out other sessions/i });

    await user.click(signOutCheckbox);
    await user.type(newInput, 'ValidPass123!');
    await user.type(confirmInput, 'ValidPass123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(currentUser.updatePassword).toHaveBeenCalledWith({
        newPassword: 'ValidPass123!',
        signOutOfOtherSessions: false,
      });
    });

    expect(await screen.findByText(/password updated successfully/i)).toBeInTheDocument();
    expect(newInput).toHaveValue('');
    expect(confirmInput).toHaveValue('');
  });

  it('surfaces reverification cancellation errors', async () => {
    currentUser.updatePassword.mockResolvedValueOnce(null);
    const user = userEvent.setup();
    renderProfile();

    const { newInput, confirmInput } = getPasswordFields();
    await user.type(newInput, 'ValidPass123!');
    await user.type(confirmInput, 'ValidPass123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByText(/verification was cancelled/i)).toBeInTheDocument();
  });

  it('maps clerk errors to friendly text', async () => {
    currentUser.updatePassword.mockRejectedValueOnce({
      errors: [{ code: 'form_password_pwned' }],
    });

    const user = userEvent.setup();
    renderProfile();

    const { newInput, confirmInput } = getPasswordFields();
    await user.type(newInput, 'ValidPass123!');
    await user.type(confirmInput, 'ValidPass123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByText(/appears in known breaches/i)).toBeInTheDocument();
  });

  it('shows signed out message when not signed in', () => {
    __setSignedIn(false);
    renderProfile();

    expect(
      screen.getByText(/you need to sign in to manage your password/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /update password/i })).not.toBeInTheDocument();
  });
});
