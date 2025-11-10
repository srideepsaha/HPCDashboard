/* eslint-disable testing-library/no-wait-for-multiple-assertions */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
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

    await waitFor(() => {
      expect(screen.getByText(/welcome back, john doe/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/last login:/i)).toBeInTheDocument();
  });

  it('displays KPI cards with correct values', async () => {
    render(<DashboardHome />);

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

  it('shows loading state for KPIs', () => {
    api.fetchDashboardKpis.mockReturnValue(new Promise(() => { })); // Never resolves
    render(<DashboardHome />);

    expect(screen.getAllByText('Loading…')).toHaveLength(4);
  });

  it('displays recent jobs table', async () => {
    render(<DashboardHome />);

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

    await waitFor(() => {
      const badge = screen.getByText('2');
      expect(badge).toBeInTheDocument();
    });
  });

  it('refreshes notifications', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);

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

    const themeButton = screen.getByTitle(/toggle dark mode/i);
    await user.click(themeButton);

    expect(mockToggleTheme).toHaveBeenCalled();
  });

  it('handles logout', async () => {
    mockSignOut.mockResolvedValue();
    const user = userEvent.setup();
    render(<DashboardHome />);

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled();
      expect(window.location.href).toBe('/signin');
    });
  });

  it('sends sample data', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);

    const sendSampleButton = screen.getByRole('button', { name: /send sample/i });
    await user.click(sendSampleButton);

    await waitFor(() => {
      expect(api.postJobsBulkArray).toHaveBeenCalled();
      expect(global.alert).toHaveBeenCalledWith('Inserted 4 rows into job_insert_buffer');
    });
  });

  it('handles send sample error', async () => {
    api.postJobsBulkArray.mockRejectedValue(new Error('Network error'));
    const user = userEvent.setup();
    render(<DashboardHome />);

    const sendSampleButton = screen.getByRole('button', { name: /send sample/i });
    await user.click(sendSampleButton);

    await waitFor(() => {
      expect(global.alert).toHaveBeenCalledWith('Insert failed: Network error');
    });
  });

  it('handles send sample without ingest token', async () => {
    Storage.prototype.getItem.mockReturnValue('');
    const user = userEvent.setup();
    render(<DashboardHome />);

    const sendSampleButton = screen.getByRole('button', { name: /send sample/i });
    await user.click(sendSampleButton);

    await waitFor(() => {
      expect(global.alert).toHaveBeenCalledWith(
        'Enter an ingest token in the "New Job" dialog before sending samples.',
      );
    });
  });

  it('refreshes job list', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    api.fetchJobsOverview.mockClear();
    const viewJobsButton = screen.getByRole('button', { name: /view jobs/i });
    await user.click(viewJobsButton);

    await waitFor(() => {
      expect(api.fetchJobsOverview).toHaveBeenCalled();
      expect(global.alert).toHaveBeenCalledWith('Fetched 2 job(s).');
    });
  });

  it('displays empty state when no jobs', async () => {
    api.fetchJobsOverview.mockResolvedValue({ items: [] });
    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText(/no jobs have been ingested yet/i)).toBeInTheDocument();
    });
  });

  it('displays error state for jobs', async () => {
    api.fetchJobsOverview.mockRejectedValue(new Error('Failed to load jobs'));
    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load jobs')).toBeInTheDocument();
    });
  });

  it('displays error state for KPIs', async () => {
    api.fetchDashboardKpis.mockRejectedValue(new Error('Failed to load KPIs'));
    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText(/failed to load live metrics/i)).toBeInTheDocument();
    });
  });

  it('navigates to profile page', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);

    const profileButton = screen.getByTitle(/john doe/i);
    await user.click(profileButton);

    expect(window.location.href).toBe('/profile');
  });

  it('displays user initials when no image', () => {
    useUser.mockReturnValue({
      user: {
        id: 'user_123',
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      },
    });

    render(<DashboardHome />);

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

    await waitFor(() => {
      expect(screen.queryByText('User ID')).not.toBeInTheDocument();
    });
  });

  it('shows filtered jobs empty state', async () => {
    const user = userEvent.setup();
    render(<DashboardHome />);

    await waitFor(() => {
      expect(screen.getByText('test_job_1')).toBeInTheDocument();
    });

    const jobIdInput = screen.getByPlaceholderText(/search job id/i);
    await user.type(jobIdInput, 'nonexistent');

    await waitFor(() => {
      expect(screen.getByText(/no jobs match the current filters/i)).toBeInTheDocument();
    });
  });

  it('handles SSE connection', () => {
    const mockClose = jest.fn();
    api.openJobsOverviewStream.mockReturnValue({ close: mockClose });

    const { unmount } = render(<DashboardHome />);

    expect(api.openJobsOverviewStream).toHaveBeenCalled();

    unmount();

    expect(mockClose).toHaveBeenCalled();
  });
});
