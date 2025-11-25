/* eslint-disable testing-library/no-wait-for-multiple-assertions */
/* eslint-disable testing-library/prefer-find-by */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignUp from '../SignUp';

jest.mock('@clerk/clerk-react', () => ({
  useSignUp: jest.fn(),
  useClerk: jest.fn(),
  useAuth: jest.fn(),
}));

const { useSignUp, useClerk, useAuth } = require('@clerk/clerk-react');

const mockSignUp = {
  create: jest.fn(),
};
const mockSetActive = jest.fn();
const mockSignOut = jest.fn();
const mockGetToken = jest.fn();

describe('SignUp', () => {
  beforeEach(() => {
    mockSignUp.create.mockResolvedValue({
      status: 'complete',
      createdSessionId: 'sess_123',
    });
    mockSetActive.mockResolvedValue();
    mockSignOut.mockResolvedValue();
    mockGetToken.mockResolvedValue('token_123');

    useSignUp.mockReturnValue({ isLoaded: true, signUp: mockSignUp });
    useClerk.mockReturnValue({ setActive: mockSetActive, signOut: mockSignOut });
    useAuth.mockReturnValue({ isSignedIn: false, getToken: mockGetToken });

    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    delete window.location;
    window.location = { href: '' };
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete global.fetch;
  });

  const fillRequiredFields = async (user) => {
    await user.type(screen.getByLabelText(/first name/i), 'Ada');
    await user.type(screen.getByLabelText(/last name/i), 'Lovelace');
    await user.type(screen.getByLabelText(/username/i), 'ada_dev');
    await user.type(screen.getByLabelText(/^email$/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPwd1!');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPwd1!');
  };

  it('shows validation errors when submitting invalid form', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    await user.type(screen.getByLabelText(/first name/i), 'Ada');
    await user.type(screen.getByLabelText(/last name/i), 'Lovelace');
    await user.type(screen.getByLabelText(/username/i), 'ab');
    await user.type(screen.getByLabelText(/^email$/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(mockSignUp.create).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen.getByText(
          'Username must be 3-20 characters, letters, numbers, and underscores only',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
      expect(screen.getByText('8+ chars, with letters and a number')).toBeInTheDocument();
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  it('submits signup data and redirects on success', async () => {
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(mockSignUp.create).toHaveBeenCalledTimes(1));
    expect(mockSignUp.create).toHaveBeenCalledWith({
      emailAddress: 'ada@example.com',
      username: 'ada_dev',
      password: 'StrongPwd1!',
      firstName: 'Ada',
      lastName: 'Lovelace',
    });
    await waitFor(() => {
      expect(mockSetActive).toHaveBeenCalledWith({ session: 'sess_123' });
      expect(window.location.href).toBe('/dashboard');
    });
  });

  it('shows additional verification message when status is not complete', async () => {
    mockSignUp.create.mockResolvedValueOnce({
      status: 'needs_verification',
    });
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockSignUp.create).toHaveBeenCalledTimes(1);
      expect(
        screen.getByText('Additional verification is required in your Clerk settings.'),
      ).toBeInTheDocument();
    });
    expect(mockSetActive).not.toHaveBeenCalled();
  });

  it('shows server error message when signup fails', async () => {
    mockSignUp.create.mockRejectedValueOnce({ message: 'Signup failed' });
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByText('Signup failed')).toBeInTheDocument(),
    );
  });

  it('shows default error message when no specific error provided', async () => {
    mockSignUp.create.mockRejectedValueOnce({});
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByText('Signup failed')).toBeInTheDocument(),
    );
  });

  it('shows already-signed-in message when session already exists', async () => {
    mockSignUp.create.mockRejectedValueOnce({
      message: 'Session already exists for this user',
    });
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          'You are already signed in. Continue to dashboard or sign out to create a new account.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText(/go to dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/use another account \(sign out\)/i)).toBeInTheDocument();
    });
  });

  it('shows password strength indicator', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(passwordInput, 'abc');
    expect(screen.getByText('weak')).toBeInTheDocument();

    await user.clear(passwordInput);
    await user.type(passwordInput, 'Test1234');
    expect(screen.getByText('strong')).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const passwordInput = screen.getByLabelText(/^password$/i);
    await user.type(passwordInput, 'TestPassword1');

    expect(passwordInput).toHaveAttribute('type', 'password');

    const showButton = screen.getAllByRole('button', { name: /show/i })[0];
    await user.click(showButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getAllByRole('button', { name: /hide/i })[0]).toBeInTheDocument();
  });

  it('validates username format on blur', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const usernameInput = screen.getByLabelText(/username/i);
    await user.type(usernameInput, 'ab');
    await user.tab();

    await waitFor(() => {
      expect(
        screen.getByText(
          'Username must be 3-20 characters, letters, numbers, and underscores only',
        ),
      ).toBeInTheDocument();
    });
  });

  it('disables submit button when form is incomplete', () => {
    render(<SignUp />);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    expect(submitButton).toBeDisabled();
  });

  it('enables submit button when all required fields are filled', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    expect(submitButton).toBeDisabled();

    await fillRequiredFields(user);

    expect(submitButton).not.toBeDisabled();
  });
});
