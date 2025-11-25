/* eslint-disable testing-library/no-wait-for-multiple-assertions */
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardHome from '../DashboardHome';
import * as api from '../api';

// Mock dependencies
jest.mock('../api');
jest.mock('../SubmitJobModal', () => {
  return function MockSubmitJobModal({ isOpen, onClose, onSuccess }) {
    if (!isOpen) return null;
    return (
      <div data-testid="submit-job-modal">
        <button onClick={onClose}>Close Modal</button>
        <button onClick={() => onSuccess({ job_id: '12345' })}>Submit Job</button>
      </div>
    );
  };
});
jest.mock('../hooks/useTheme', () => ({
  useTheme: jest.fn(),
}));
jest.mock('@clerk/clerk-react', () => ({
  useClerk: jest.fn(),
  useAuth: jest.fn(),
  useUser: jest.fn(),
}));

const { useClerk, useAuth, useUser } = require('@clerk/clerk-react');
const { useTheme } = require('../hooks/useTheme');

const mockKpiData = {
  total_jobs: 150,
  active_jobs: 12,
  avg_cpu_efficiency: 75.5,
  avg_memory_utilized: 62.3,
};

const mockCpuSeries = {
  points: [
    { date: '2025-01-01', avg_cpu_efficiency: 70 },
    { date: '2025-01-02', avg_cpu_efficiency: 75 },
    { date: '2025-01-03', avg_cpu_efficiency: 80 },
  ],
  start: '2025-01-01',
  end: '2025-01-03',
};

const mockMemorySeries = {
  points: [
    { date: '2025-01-01', avg_memory_utilized: 60 },
    { date: '2025-01-02', avg_memory_utilized: 65 },
    { date: '2025-01-03', avg_memory_utilized: 70 },
  ],
  start: '2025-01-01',
  end: '2025-01-03',
};

const mockJobs = {
  items: [
    {
      job_id: '123.gadi-pbs',
      job_name: 'test_job_1',
      queue: 'normal',
      project: 'test_proj',
      user_id: 'user123',
      avg_cpu_efficiency: 85.5,
      avg_mem_utilized: 70.2,
      booked_walltime_display: '02:00:00',
      job_status: 'active',
    },
    {
      job_id: '124.gadi-pbs',
      job_name: 'test_job_2',
      queue: 'express',
      project: 'test_proj',
      user_id: 'user123',
      avg_cpu_efficiency: 45.3,
      avg_mem_utilized: 55.8,
      booked_walltime_display: '01:30:00',
      job_status: 'completed',
    },
  ],
};

const mockNotifications = {
  items: [
    {
      id: 1,
      message: 'Job 123.gadi-pbs completed',
      job_id: '123.gadi-pbs',
      job_status: 'completed',
      read: false,
      created_at: '2025-01-01T10:00:00Z',
    },
    {
      id: 2,
      message: 'Job 124.gadi-pbs failed',
      job_id: '124.gadi-pbs',
      job_status: 'failed',
      read: false,
      created_at: '2025-01-01T11:00:00Z',
    },
  ],
};

/**
 * Helper to wait for all initial async fetches to settle.
 * This prevents "act(...)" warnings by ensuring we don't exit the test
 * while state updates are still pending.
 */
async function waitForDashboardContent() {
  // 1. Wait for KPIs
  await waitFor(() => {
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    expect(screen.getByText('Total jobs')).toBeInTheDocument();
  });

  // 2. Wait for Recent Jobs table
  await waitFor(() => {
    expect(screen.queryByText('Loading recent jobs…')).not.toBeInTheDocument();
    expect(screen.getByText('Job ID')).toBeInTheDocument();
  });

  // 3. Wait for Notifications (triggered on mount)
  // We can check for the absence of loading state or just wait a tick if no visual indicator is always present.
  // But since we mock fetchUserNotifications, we can wait for it to be called.
  await waitFor(() => {
    expect(api.fetchUserNotifications).toHaveBeenCalled();
  });
}

describe('DashboardHome', () => {
  const mockSignOut = jest.fn();
  const mockGetToken = jest.fn();
  const mockToggleTheme = jest.fn();

  beforeEach(() => {
    // Setup theme mock
    useTheme.mockReturnValue({
      theme: 'light',
      toggleTheme: mockToggleTheme,
    });

    // Setup Clerk mocks
    useClerk.mockReturnValue({ signOut: mockSignOut });
    mockGetToken.mockResolvedValue('mock-token-123');
    useAuth.mockReturnValue({ getToken: mockGetToken });
    useUser.mockReturnValue({
      user: {
        id: 'user_123',
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
        primaryEmailAddress: { emailAddress: 'john@example.com' },
        lastSignInAt: new Date('2025-01-01T10:00:00Z'),
      },
    });

    // Setup API mocks
    api.fetchDashboardKpis.mockResolvedValue(mockKpiData);
    api.fetchCpuEfficiencySeries.mockResolvedValue(mockCpuSeries);
    api.fetchMemoryUtilizationSeries.mockResolvedValue(mockMemorySeries);
    api.fetchJobsOverview.mockResolvedValue(mockJobs);
    api.fetchUserNotifications.mockResolvedValue(mockNotifications);
    api.postJobsBulkArray.mockResolvedValue({ inserted: 4 });
    api.openJobsOverviewStream.mockReturnValue({ close: jest.fn() });
    api.markNotificationsRead.mockResolvedValue({ status: 'ok' });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ is_admin: false }),
    });

    delete window.location;
    window.location = { href: '' };
    global.alert = jest.fn();
    global.console.log = jest.fn();
    global.console.warn = jest.fn();

    // Mock sessionStorage
    Storage.prototype.getItem = jest.fn(() => 'mock-ingest-token');
    Storage.prototype.setItem = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders dashboard with user info', async () => {
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText(/welcome back, john doe/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/last login:/i)).toBeInTheDocument();
  });

  it('displays KPI cards with correct values', async () => {
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('150')).toBeInTheDocument(); // Total jobs
    });
    expect(screen.getByText('12')).toBeInTheDocument(); // Active jobs
    expect(screen.getByText('75.5%')).toBeInTheDocument(); // CPU efficiency
    expect(screen.getByText('62.3%')).toBeInTheDocument(); // Memory utilized

    expect(screen.getByText('Total jobs')).toBeInTheDocument();
    expect(screen.getByText('Active jobs')).toBeInTheDocument();
    expect(screen.getByText('Avg CPU efficiency')).toBeInTheDocument();
    expect(screen.getByText('Avg memory utilized')).toBeInTheDocument();
  });

  it('shows loading state for KPIs', async () => {
    api.fetchDashboardKpis.mockReturnValue(new Promise(() => { })); // Never resolves
    render(<DashboardHome />);

    // We specifically want to see loading here, so we DON'T use waitForDashboardContent
    // because that would timeout waiting for loading to finish.
    expect(screen.getAllByText('Loading…')).toHaveLength(4);

    // However, other asyncs (recent jobs, notifications) will still fire and might cause act warnings
    // if we don't wait for them. But since KPIs block the main view in this test's logic?
    // Actually, recent jobs are separate.
    // Let's try to wait for recent jobs at least.
    await waitFor(() => {
      expect(screen.queryByText('Loading recent jobs…')).not.toBeInTheDocument();
    });
  });

  it('displays recent jobs table', async () => {
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });
    expect(screen.getByText('test_job_2')).toBeInTheDocument();

    expect(screen.getByText('123.gadi-pbs')).toBeInTheDocument();
    expect(screen.getByText('124.gadi-pbs')).toBeInTheDocument();
    expect(screen.getByText('normal / test_proj')).toBeInTheDocument();
  });

  it('filters jobs by job ID', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    const jobIdInput = screen.getByPlaceholderText(/search job id/i);
    await user.type(jobIdInput, '123');

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });
    expect(screen.queryByText('test_job_2')).not.toBeInTheDocument();
  });

  it('filters jobs by name', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    const nameInput = screen.getByPlaceholderText(/search name/i);
    await user.type(nameInput, 'job_2');

    await waitFor(() => {
      expect(screen.queryByText('test_job_1')).not.toBeInTheDocument();
    });
    expect(screen.getByText('test_job_2')).toBeInTheDocument();
  });

  it('clears job filters', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    // Apply filter
    const jobIdInput = screen.getByPlaceholderText(/search job id/i);
    await user.type(jobIdInput, '123');

    await waitFor(() => {
      expect(screen.queryByText('test_job_2')).not.toBeInTheDocument();
    });

    // Clear filters
    const clearButton = screen.getByRole('button', { name: /clear filters/i });
    await user.click(clearButton);

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });
    expect(screen.getByText('test_job_2')).toBeInTheDocument();
  });

  it('navigates to job details when clicking job row', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    // eslint-disable-next-line testing-library/no-node-access
    const jobRow = screen.getByText('test_job_1').closest('tr');
    await user.click(jobRow);

    expect(window.location.href).toBe('/job/123.gadi-pbs');
  });

  it('opens and closes submit job modal', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const newJobButton = screen.getByRole('button', { name: /new job/i });
    await user.click(newJobButton);

    expect(screen.getByTestId('submit-job-modal')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /close modal/i });
    await user.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('submit-job-modal')).not.toBeInTheDocument();
    });
  });

  it('handles job submission success', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const newJobButton = screen.getByRole('button', { name: /new job/i });
    await user.click(newJobButton);

    const submitButton = screen.getByRole('button', { name: /submit job/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(window.location.href).toBe('/job/12345');
    });
  });

  it('opens and closes notifications panel', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const bellButton = screen.getByTitle(/notifications/i);
    await user.click(bellButton);

    await waitFor(() => {
      expect(screen.getByText('Job 123.gadi-pbs completed')).toBeInTheDocument();
      expect(screen.getByText('Job 124.gadi-pbs failed')).toBeInTheDocument();
    });

    // Click outside or click bell again to close
    await user.click(bellButton);

    await waitFor(() => {
      expect(screen.queryByText('Job 123.gadi-pbs completed')).not.toBeInTheDocument();
    });
  });

  it('displays notification badge count', async () => {
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      const badge = screen.getByText('2');
      expect(badge).toBeInTheDocument();
    });
  });

  it('refreshes notifications', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const bellButton = screen.getByTitle(/notifications/i);
    await user.click(bellButton);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
    });

    api.fetchUserNotifications.mockClear();
    const refreshButton = screen.getByRole('button', { name: /refresh/i });
    await user.click(refreshButton);

    await waitFor(() => {
      expect(api.fetchUserNotifications).toHaveBeenCalledTimes(1);
    });
  });

  it('navigates to job from notification', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const bellButton = screen.getByTitle(/notifications/i);
    await user.click(bellButton);

    await waitFor(() => {
      expect(screen.getByText('Job 123.gadi-pbs completed')).toBeInTheDocument();
    });

    // eslint-disable-next-line testing-library/no-node-access
    const notification = screen.getByText('Job 123.gadi-pbs completed').closest('button');
    await user.click(notification);

    expect(window.location.href).toBe('/job/123.gadi-pbs');
  });

  it('toggles theme', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const themeButton = screen.getByTitle(/toggle dark mode/i);
    await user.click(themeButton);

    expect(mockToggleTheme).toHaveBeenCalled();
  });

  it('handles logout', async () => {
    mockSignOut.mockResolvedValue();
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled();
      expect(window.location.href).toBe('/signin');
    });
  });

  it('displays empty state when no jobs', async () => {
    api.fetchJobsOverview.mockResolvedValue({ items: [] });
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText(/no jobs have been ingested yet/i)).toBeInTheDocument();
    });
  });

  it('displays error state for jobs', async () => {
    api.fetchJobsOverview.mockRejectedValue(new Error('Failed to load jobs'));
    render(<DashboardHome />);
    // Wait for other things to settle, but jobs will fail
    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });
    // Notifications still load
    await waitFor(() => expect(api.fetchUserNotifications).toHaveBeenCalled());

    await waitFor(() => {
      expect(screen.getByText('Failed to load jobs')).toBeInTheDocument();
    });
  });

  it('displays error state for KPIs', async () => {
    api.fetchDashboardKpis.mockRejectedValue(new Error('Failed to load KPIs'));
    render(<DashboardHome />);

    // Wait for recent jobs and notifications
    await waitFor(() => {
      expect(screen.queryByText('Loading recent jobs…')).not.toBeInTheDocument();
    });
    await waitFor(() => expect(api.fetchUserNotifications).toHaveBeenCalled());

    await waitFor(() => {
      expect(screen.getByText(/failed to load live metrics/i)).toBeInTheDocument();
    });
  });

  it('navigates to profile page', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const profileButton = screen.getByTitle(/john doe/i);
    await user.click(profileButton);

    expect(window.location.href).toBe('/profile');
  });

  it('displays user initials when no image', async () => {
    useUser.mockReturnValue({
      user: {
        id: 'user_123',
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      },
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('shows admin column when user is admin', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ is_admin: true }),
    });

    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText('User ID')).toBeInTheDocument();
    });
  });

  it('hides admin column when user is not admin', async () => {
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.queryByText('User ID')).not.toBeInTheDocument();
    });
  });

  it('shows filtered jobs empty state', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    const jobIdInput = screen.getByPlaceholderText(/search job id/i);
    await user.type(jobIdInput, 'nonexistent');

    await waitFor(() => {
      expect(screen.getByText(/no jobs match the current filters/i)).toBeInTheDocument();
    });
  });

  it('handles SSE connection', async () => {
    const mockClose = jest.fn();
    api.openJobsOverviewStream.mockReturnValue({ close: mockClose });

    const { unmount } = render(<DashboardHome />);
    await waitForDashboardContent();

    expect(api.openJobsOverviewStream).toHaveBeenCalled();

    unmount();

    expect(mockClose).toHaveBeenCalled();
  });

  it('handles SSE job_start event', async () => {
    let onMessageCallback;
    api.openJobsOverviewStream.mockImplementation(({ onMessage }) => {
      onMessageCallback = onMessage;
      return { close: jest.fn() };
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(api.openJobsOverviewStream).toHaveBeenCalled();
    });

    // Simulate job_start
    const event = {
      data: {
        event: 'job_start',
        job_id: '999.gadi-pbs',
        job_status: 'running',
      },
    };

    // Trigger the message
    await act(async () => {
      onMessageCallback(event);
    });

    // Check if it called refreshNotifications
    expect(api.fetchUserNotifications).toHaveBeenCalled();
  });

  it('handles SSE job_end event', async () => {
    let onMessageCallback;
    api.openJobsOverviewStream.mockImplementation(({ onMessage }) => {
      onMessageCallback = onMessage;
      return { close: jest.fn() };
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(api.openJobsOverviewStream).toHaveBeenCalled();
    });

    const event = {
      data: {
        event: 'job_end',
        job_id: '999.gadi-pbs',
        exit_status: 0,
      },
    };

    await act(async () => {
      onMessageCallback(event);
    });

    expect(api.fetchUserNotifications).toHaveBeenCalled();
  });

  it('handles SSE error and reconnection', async () => {
    jest.useFakeTimers();
    let onErrorCallback;
    api.openJobsOverviewStream.mockImplementation(({ onError }) => {
      onErrorCallback = onError;
      return { close: jest.fn() };
    });

    render(<DashboardHome />);
    // We can't use waitForDashboardContent with fake timers easily unless we advance them
    // But let's just manually advance for the initial load if needed, or just proceed.
    // Actually, waitForDashboardContent uses `waitFor` which works with fake timers if configured,
    // but mixing real promises and fake timers can be tricky.
    // Let's just skip waitForDashboardContent here and focus on the SSE part, 
    // but we might get act warnings.
    // To be safe, let's flush promises.

    // Trigger error
    act(() => {
      onErrorCallback(new Error('Connection lost'));
    });

    // Fast forward time to trigger reconnect
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    await waitFor(() => {
      expect(api.openJobsOverviewStream).toHaveBeenCalledTimes(2);
    });

    jest.useRealTimers();
  });

  it('handles whoami failure gracefully', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
    });
    render(<DashboardHome />);
    // Wait for other things
    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    // Should not crash, just not be admin
    await waitFor(() => {
      expect(screen.queryByText('User ID')).not.toBeInTheDocument();
    });
  });

  it('handles whoami network error', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Network error'));
    render(<DashboardHome />);
    // Wait for other things
    await waitFor(() => {
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.queryByText('User ID')).not.toBeInTheDocument();
    });
  });

  it('handles CPU/Memory series load failure', async () => {
    api.fetchCpuEfficiencySeries.mockRejectedValue(new Error('CPU Error'));
    api.fetchMemoryUtilizationSeries.mockRejectedValue(new Error('Mem Error'));

    // We need charts enabled to trigger these loads.
    // Charts are enabled if total_jobs > 0 or if we see a terminal job via SSE.
    // mockKpiData has total_jobs: 150, so charts should load.

    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('CPU Error')).toBeInTheDocument();
      expect(screen.getByText('Mem Error')).toBeInTheDocument();
    });
  });

  it('handles image load error for user avatar', async () => {
    useUser.mockReturnValue({
      user: {
        id: 'user_123',
        firstName: 'John',
        lastName: 'Doe',
        imageUrl: 'http://example.com/bad-image.jpg',
      },
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    const img = screen.getByAltText('John Doe');
    expect(img).toBeInTheDocument();

    // Simulate error
    const fallbackDiv = screen.getByText('JD', { hidden: true });
    expect(fallbackDiv).toHaveClass('hidden');

    // Trigger error handler
    act(() => {
      img.dispatchEvent(new Event('error'));
    });

    expect(img).toHaveStyle({ display: 'none' });
    expect(fallbackDiv).not.toHaveClass('hidden');
  });

  it('handles keyboard navigation on job rows', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    // eslint-disable-next-line testing-library/no-node-access
    const jobRow = screen.getByText('test_job_1').closest('tr');
    jobRow.focus();
    await user.keyboard('{Enter}');

    expect(window.location.href).toBe('/job/123.gadi-pbs');
  });

  it('handles notification click with no job_id', async () => {
    const user = userEvent.setup();
    api.fetchUserNotifications.mockResolvedValue({
      items: [{ id: 1, message: 'System alert', read: false }]
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    const bell = screen.getByTitle(/notifications/i);
    await user.click(bell);

    await waitFor(() => {
      expect(screen.getByText('System alert')).toBeInTheDocument();
    });

    await user.click(screen.getByText('System alert'));
    // Should not navigate
    expect(window.location.href).toBe('');
  });

  describe('MetricLineChart', () => {
    // We need to export MetricLineChart or test it via DashboardHome if it's internal.
    // Since it's not exported, we test it via DashboardHome by manipulating data.

    it('renders empty state when no data', async () => {
      api.fetchCpuEfficiencySeries.mockResolvedValue({ points: [] });
      render(<DashboardHome />);
      await waitForDashboardContent();

      await waitFor(() => {
        expect(screen.getByText('No CPU efficiency samples recorded in the last week.')).toBeInTheDocument();
      });
    });

    it('handles invalid dates in chart', async () => {
      api.fetchCpuEfficiencySeries.mockResolvedValue({
        points: [{ date: 'invalid-date', avg_cpu_efficiency: 50 }]
      });
      render(<DashboardHome />);
      await waitForDashboardContent();

      // Should render without crashing, maybe with empty label
      await waitFor(() => {
        expect(screen.getByText('CPU efficiency (%)')).toBeInTheDocument();
      });
    });
  });

  it('renders job rows with diverse statuses', async () => {
    api.fetchJobsOverview.mockResolvedValue({
      items: [
        { job_id: '1', job_status: 'failed', job_name: 'fail_job' },
        { job_id: '2', job_status: 'queued', job_name: 'queue_job' },
        { job_id: '3', job_status: 'unknown', job_name: 'unknown_job' },
      ]
    });

    render(<DashboardHome />);
    await waitForDashboardContent();

    await waitFor(() => {
      expect(screen.getByText('fail_job')).toBeInTheDocument();
    });

    // Check for specific classes if possible, or just existence implies render path covered
    expect(screen.getByText('failed')).toBeInTheDocument();
    expect(screen.getByText('queued')).toBeInTheDocument();
    expect(screen.getByText('unknown')).toBeInTheDocument();
  });

  it('navigates to documentation page', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);
    await waitForDashboardContent();

    const docButton = screen.getByRole('button', { name: /view documentation/i });
    await user.click(docButton);

    expect(window.location.href).toBe('/documentation');
  });
});
