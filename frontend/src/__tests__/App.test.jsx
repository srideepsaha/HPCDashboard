import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { API_BASE } from '../api';

jest.mock('../App.css', () => ({}));
jest.mock('../SignUp', () => () => <div data-testid="sign-up-view" />);
jest.mock('../SignIn', () => () => <div data-testid="sign-in-view" />);
jest.mock('../DashboardHome', () => () => <div data-testid="dashboard-home" />);
jest.mock('../Profile', () => () => <div data-testid="profile-view" />);
jest.mock('../JobDetails', () => () => <div data-testid="job-details-view" />);
jest.mock('../Documentation', () => () => <div data-testid="docs-view" />);

const mockUseUser = jest.fn();
const mockUseAuth = jest.fn();
const mockUseClerk = jest.fn();
const mockRedirectToSignIn = jest.fn(({ signInUrl }) => (
  <div data-testid="redirect-signin" data-url={signInUrl} />
));

jest.mock('@clerk/clerk-react', () => ({
  __esModule: true,
  useUser: () => mockUseUser(),
  useAuth: () => mockUseAuth(),
  useClerk: () => mockUseClerk(),
  RedirectToSignIn: (props) => {
    mockRedirectToSignIn(props);
    return <div data-testid="redirect-signin" data-url={props.signInUrl} />;
  },
  SignedIn: ({ children }) => <>{children}</>,
  SignedOut: ({ children }) => <>{children}</>,
}));

const clerkState = {
  user: {},
  auth: {},
  clerk: {},
};

const setPath = (path) => {
  delete window.location;
  window.location = {
    pathname: path,
    href: `http://localhost${path}`,
  };
};

const createResponse = ({ ok = true, status = 200, textValue = '' } = {}) => ({
  ok,
  status,
  text: jest.fn().mockResolvedValue(textValue),
  json: jest.fn().mockResolvedValue({}),
});

const renderAppAt = (path) => {
  setPath(path);
  return render(<App />);
};

beforeEach(() => {
  clerkState.user = { isLoaded: true, isSignedIn: false, user: null };
  clerkState.auth = { isLoaded: true, getToken: jest.fn().mockResolvedValue('token-123') };
  clerkState.clerk = { signOut: jest.fn().mockResolvedValue() };

  mockUseUser.mockImplementation(() => clerkState.user);
  mockUseAuth.mockImplementation(() => clerkState.auth);
  mockUseClerk.mockImplementation(() => clerkState.clerk);

  global.fetch = jest.fn().mockResolvedValue(createResponse());
  setPath('/');
  delete global.Notification;
});

afterEach(() => {
  jest.clearAllMocks();
  delete global.fetch;
});

describe('App routing and auth gates', () => {
  it('renders SignUp when path is /signup', () => {
    renderAppAt('/signup');
    expect(screen.getByTestId('sign-up-view')).toBeInTheDocument();
  });

  it('renders SignIn when path is /signin', () => {
    renderAppAt('/signin');
    expect(screen.getByTestId('sign-in-view')).toBeInTheDocument();
  });

  it('shows landing content on the root path', () => {
    renderAppAt('/');
    expect(
      screen.getByRole('heading', { name: /welcome to the hpc resource dashboard/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows a spinner while Clerk is still loading for protected routes', () => {
    clerkState.user = { isLoaded: false, isSignedIn: false };
    clerkState.auth = { isLoaded: false, getToken: jest.fn() };
    renderAppAt('/dashboard');
    expect(screen.getByText(/Resuming connection/i)).toBeInTheDocument();
  });

  it('redirects to sign in when the user is not authenticated', async () => {
    clerkState.user = { isLoaded: true, isSignedIn: false };
    renderAppAt('/dashboard');
    await waitFor(() => {
      expect(mockRedirectToSignIn).toHaveBeenCalled();
    });
    expect(mockRedirectToSignIn.mock.calls[0][0]).toMatchObject({ signInUrl: '/signin' });
  });

  it('renders DashboardHome after backend validation succeeds', async () => {
    clerkState.user = { isLoaded: true, isSignedIn: true };
    const getToken = jest.fn().mockResolvedValue('validated-token');
    clerkState.auth = { isLoaded: true, getToken };

    renderAppAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByTestId('dashboard-home')).toBeInTheDocument();
    });

    expect(getToken).toHaveBeenCalledWith({ template: 'Authentication', skipCache: true });
    const [whoamiUrl, options] = global.fetch.mock.calls.at(-1);
    expect(whoamiUrl).toBe(`${API_BASE}/whoami`);
    expect(options.headers.Authorization).toBe('Bearer validated-token');
  });

  it('shows error screen and allows retry to recover', async () => {
    clerkState.user = { isLoaded: true, isSignedIn: true };
    const failingResponse = createResponse({ ok: false, status: 500, textValue: 'nope' });
    const successResponse = createResponse();
    global.fetch
      .mockResolvedValueOnce(failingResponse)
      .mockResolvedValueOnce(successResponse);

    const user = userEvent.setup();
    renderAppAt('/dashboard');

    expect(await screen.findByText(/Authentication error: /i)).toHaveTextContent('500 — nope');

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByTestId('dashboard-home')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('allows signing out from the error screen', async () => {
    clerkState.user = { isLoaded: true, isSignedIn: true };
    const failingResponse = createResponse({ ok: false, status: 500, textValue: 'fail' });
    global.fetch.mockResolvedValueOnce(failingResponse);

    const user = userEvent.setup();
    renderAppAt('/dashboard');

    await screen.findByText(/Authentication error/i);

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(clerkState.clerk.signOut).toHaveBeenCalled();
    });
    expect(window.location.href).toBe('/signin');
  });
});
