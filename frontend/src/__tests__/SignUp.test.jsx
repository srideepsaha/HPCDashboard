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
  prepareEmailAddressVerification: jest.fn(),
  attemptEmailAddressVerification: jest.fn(),
};
const mockSetActive = jest.fn();
const mockSignOut = jest.fn();
const mockGetToken = jest.fn();

describe('SignUp', () => {
  beforeEach(() => {
    mockSignUp.create.mockResolvedValue({});
    mockSignUp.prepareEmailAddressVerification.mockResolvedValue({});
    mockSignUp.attemptEmailAddressVerification.mockResolvedValue({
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
    await user.click(screen.getByRole('checkbox'));
  };

  it('shows validation errors when submitting invalid form', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    // Fill in invalid data
    await user.type(screen.getByLabelText(/first name/i), 'Ada');
    await user.type(screen.getByLabelText(/last name/i), 'Lovelace');
    await user.type(screen.getByLabelText(/username/i), 'ab'); // Too short
    await user.type(screen.getByLabelText(/^email$/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('checkbox'));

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

  it('submits signup data and transitions to verification step', async () => {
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
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /verify your email/i })).toBeInTheDocument(),
    );
    expect(screen.getByLabelText(/verification code/i)).toBeInTheDocument();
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
    expect(mockSignUp.prepareEmailAddressVerification).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/verification code/i)).not.toBeInTheDocument();
  });

  it('shows password strength indicator', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const passwordInput = screen.getByLabelText(/^password$/i);

    // Weak password
    await user.type(passwordInput, 'abc');
    expect(screen.getByText('weak')).toBeInTheDocument();

    // Clear and type stronger password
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

  it('verifies email with correct code', async () => {
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /verify your email/i })).toBeInTheDocument(),
    );

    const codeInput = screen.getByLabelText(/verification code/i);
    await user.type(codeInput, '123456');
    await user.click(screen.getByRole('button', { name: /verify & continue/i }));

    await waitFor(() => {
      expect(mockSignUp.attemptEmailAddressVerification).toHaveBeenCalledWith({
        code: '123456',
      });
      expect(mockSetActive).toHaveBeenCalledWith({ session: 'sess_123' });
    });
  });

  it('handles email verification errors', async () => {
    mockSignUp.attemptEmailAddressVerification.mockRejectedValueOnce({
      message: 'Invalid code',
    });
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /verify your email/i })).toBeInTheDocument(),
    );

    const codeInput = screen.getByLabelText(/verification code/i);
    await user.type(codeInput, '000000');
    await user.click(screen.getByRole('button', { name: /verify & continue/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid code')).toBeInTheDocument();
    });
  });

  it('resends verification code', async () => {
    const user = userEvent.setup();
    render(<SignUp />);
    await fillRequiredFields(user);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /verify your email/i })).toBeInTheDocument(),
    );

    mockSignUp.prepareEmailAddressVerification.mockClear();
    await user.click(screen.getByRole('button', { name: /resend code/i }));

    await waitFor(() => {
      expect(mockSignUp.prepareEmailAddressVerification).toHaveBeenCalledWith({
        strategy: 'email_code',
      });
      expect(screen.getByText('Code re-sent to your email.')).toBeInTheDocument();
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
