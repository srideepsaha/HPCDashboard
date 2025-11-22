/* eslint-disable testing-library/no-wait-for-multiple-assertions */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignIn from '../SignIn';

jest.mock('@clerk/clerk-react', () => ({
  useSignIn: jest.fn(),
  useClerk: jest.fn(),
  useAuth: jest.fn(),
}));

const { useSignIn, useClerk, useAuth } = require('@clerk/clerk-react');

const mockSignIn = {
  create: jest.fn(),
  attemptFirstFactor: jest.fn(),
};
const mockSetActive = jest.fn();
const mockGetToken = jest.fn();

describe('SignIn', () => {
  beforeEach(() => {
    mockSignIn.create.mockResolvedValue({
      status: 'complete',
      createdSessionId: 'sess_123',
    });
    mockSignIn.attemptFirstFactor.mockResolvedValue({
      status: 'complete',
      createdSessionId: 'sess_456',
    });
    mockSetActive.mockResolvedValue();
    mockGetToken.mockResolvedValue('token_123');

    useSignIn.mockReturnValue({ isLoaded: true, signIn: mockSignIn });
    useClerk.mockReturnValue({ setActive: mockSetActive });
    useAuth.mockReturnValue({ isSignedIn: false, getToken: mockGetToken });

    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    delete window.location;
    window.location = { href: '' };
    global.console.warn = jest.fn();
    global.console.debug = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete global.fetch;
  });

  const fillSignInForm = async (user, username = 'testuser', password = 'TestPass123!') => {
    await user.type(screen.getByLabelText(/username/i), username);
    await user.type(screen.getByLabelText(/^password$/i), password);
  };

  it('renders sign in form correctly', () => {
    render(<SignIn />);

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /remember me/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByText(/forgot password\?/i)).toBeInTheDocument();
  });

  it('shows validation errors when submitting with whitespace only', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    await user.type(screen.getByLabelText(/username/i), '   ');
    await user.type(screen.getByLabelText(/^password$/i), 'pass');
    await user.clear(screen.getByLabelText(/^password$/i));

    const submitButton = screen.getByRole('button', { name: /^sign in$/i });
    expect(submitButton).toBeDisabled();
    expect(mockSignIn.create).not.toHaveBeenCalled();
  });

  it('shows validation error for invalid username format', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    await user.type(screen.getByLabelText(/username/i), 'ab');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Must be a valid username/i)).toBeInTheDocument();
    });
    expect(mockSignIn.create).not.toHaveBeenCalled();
  });

  it('successfully signs in with valid credentials', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    await fillSignInForm(user);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(mockSignIn.create).toHaveBeenCalledWith({
        identifier: 'testuser',
        password: 'TestPass123!',
      });
      expect(mockSetActive).toHaveBeenCalledWith({ session: 'sess_123' });
    });
  });

  it('shows server error message when sign in fails', async () => {
    mockSignIn.create.mockRejectedValueOnce({
      errors: [{ message: 'Invalid credentials' }],
    });
    const user = userEvent.setup();
    render(<SignIn />);

    await fillSignInForm(user);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('shows default error message when no specific error provided', async () => {
    mockSignIn.create.mockRejectedValueOnce({});
    const user = userEvent.setup();
    render(<SignIn />);

    await fillSignInForm(user);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid username or password')).toBeInTheDocument();
    });
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    const passwordInput = screen.getByLabelText(/^password$/i);
    await user.type(passwordInput, 'TestPassword1');

    expect(passwordInput).toHaveAttribute('type', 'password');

    const showButton = screen.getAllByRole('button', { name: /show/i })[0];
    await user.click(showButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getAllByRole('button', { name: /hide/i })[0]).toBeInTheDocument();
  });

  it('toggles remember me checkbox', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    const rememberCheckbox = screen.getByRole('checkbox', { name: /remember me/i });
    expect(rememberCheckbox).not.toBeChecked();

    await user.click(rememberCheckbox);
    expect(rememberCheckbox).toBeChecked();

    await user.click(rememberCheckbox);
    expect(rememberCheckbox).not.toBeChecked();
  });

  it('disables submit button when form is empty', () => {
    render(<SignIn />);

    const submitButton = screen.getByRole('button', { name: /^sign in$/i });
    expect(submitButton).toBeDisabled();
  });

  it('enables submit button when credentials are provided', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    const submitButton = screen.getByRole('button', { name: /^sign in$/i });
    expect(submitButton).toBeDisabled();

    await fillSignInForm(user);
    expect(submitButton).not.toBeDisabled();
  });

  it('shows submitting state during sign in', async () => {
    mockSignIn.create.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () => resolve({ status: 'complete', createdSessionId: 'sess_123' }),
            100
          )
        )
    );
    const user = userEvent.setup();
    render(<SignIn />);

    await fillSignInForm(user);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(screen.getByRole('button', { name: /signing in\.\.\./i })).toBeInTheDocument();
  });

  it('rejects email as username', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    await fillSignInForm(user, 'test@example.com', 'Password123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Must be a valid username/i)).toBeInTheDocument();
    });
    expect(mockSignIn.create).not.toHaveBeenCalled();
  });

  it('expands forgot password section', async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    const forgotPasswordToggle = screen.getByText(/forgot password\?/i);
    await user.click(forgotPasswordToggle);

    expect(screen.getByPlaceholderText(/enter your email/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset code/i })).toBeInTheDocument();
  });

  it('sends password reset code successfully', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(mockSignIn.create).toHaveBeenCalledWith({
        strategy: 'reset_password_email_code',
        identifier: 'test@example.com',
      });
      expect(screen.getByText(/we sent a reset code to your email/i)).toBeInTheDocument();
    });
  });

  it('shows error when reset email not found', async () => {
    mockSignIn.create.mockRejectedValueOnce({
      errors: [{ code: 'identifier_not_found' }],
    });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'nonexistent@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByText('No account found for that email.')).toBeInTheDocument();
    });
  });

  it('completes password reset successfully', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/enter code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/enter code/i), '123456');
    await user.type(screen.getByPlaceholderText(/new password/i), 'NewPassword123!');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(mockSignIn.attemptFirstFactor).toHaveBeenCalledWith({
        strategy: 'reset_password_email_code',
        code: '123456',
        password: 'NewPassword123!',
      });
      expect(mockSetActive).toHaveBeenCalledWith({ session: 'sess_456' });
      expect(screen.getByText(/password reset successful/i)).toBeInTheDocument();
    });
  });

  it('shows error for incorrect reset code', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    mockSignIn.attemptFirstFactor.mockRejectedValueOnce({
      errors: [{ code: 'form_code_incorrect' }],
    });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/enter code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/enter code/i), '000000');
    await user.type(screen.getByPlaceholderText(/new password/i), 'NewPassword123!');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByText('The code is incorrect.')).toBeInTheDocument();
    });
  });

  it('shows error for expired reset code', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    mockSignIn.attemptFirstFactor.mockRejectedValueOnce({
      errors: [{ code: 'form_code_expired' }],
    });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/enter code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/enter code/i), '123456');
    await user.type(screen.getByPlaceholderText(/new password/i), 'NewPassword123!');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByText(/the code has expired/i)).toBeInTheDocument();
    });
  });

  it('handles 2FA requirement during password reset', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    mockSignIn.attemptFirstFactor.mockResolvedValueOnce({
      status: 'needs_second_factor',
    });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/enter code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/enter code/i), '123456');
    await user.type(screen.getByPlaceholderText(/new password/i), 'NewPassword123!');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByText(/your account requires 2fa/i)).toBeInTheDocument();
    });
  });

  it('disables reset button when email is empty', () => {
    render(<SignIn />);

    const forgotPasswordToggle = screen.getByText(/forgot password\?/i);
    forgotPasswordToggle.click();

    const sendButton = screen.getByRole('button', { name: /send reset code/i });
    expect(sendButton).toBeDisabled();
  });

  it('toggles reset password visibility', async () => {
    mockSignIn.create.mockResolvedValueOnce({ status: 'needs_first_factor' });
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByText(/forgot password\?/i));
    await user.type(screen.getByPlaceholderText(/enter your email/i), 'test@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/enter code/i)).toBeInTheDocument();
    });

    const resetPasswordInput = screen.getByPlaceholderText(/new password/i);
    expect(resetPasswordInput).toHaveAttribute('type', 'password');

    const container = resetPasswordInput.closest('div');
    const showButton = within(container).getByRole('button', { name: /show/i });

    await user.click(showButton);

    expect(resetPasswordInput).toHaveAttribute('type', 'text');
    expect(within(container).getByRole('button', { name: /hide/i })).toBeInTheDocument();
  });
});
