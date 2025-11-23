import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JobDetails from '../JobDetails';

jest.mock('../components/TimeSeriesChart', () => ({
  __esModule: true,
  default: jest.fn((props) => <div data-testid="time-series-chart" />),
}));

jest.mock('../components/DataTable', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="data-table" />),
}));

jest.mock('../hooks/useTheme', () => ({
  useTheme: jest.fn(),
}));

jest.mock('../api', () => ({
  fetchJob: jest.fn(),
  fetchJobTimeseries: jest.fn(),
  openJobStream: jest.fn(),
}));

const TimeSeriesChart = require('../components/TimeSeriesChart').default;
const DataTable = require('../components/DataTable').default;
const { useTheme } = require('../hooks/useTheme');
const { fetchJob, fetchJobTimeseries, openJobStream } = require('../api');

describe('JobDetails', () => {
  const defaultSummary = {
    job_id: 'job-123',
    user: 'zen',
    queue: 'normal',
    job_name: 'pi',
    project: 'proj',
    booked_mem: '4gb',
    booked_mem_bytes: 4 * 1024 * 1024 * 1024,
    booked_walltime: '02:00:00',
    booked_walltime_sec: 7200,
    allowed_cpus: [0, 1, 2, 3],
    last_end: {
      t: 1_700_000_600,
      su_actual: 123.456,
      exit_status: 0,
      exit_reason: 'Success',
    },
  };

  const defaultSeries = {
    series: {
      t: [1_700_000_000, 1_700_000_120],
      rss_bytes_sum: [536_870_912, 805_306_368],
      system_cpu_efficiency: [150, 260],
      system_percpu_pct: [null, null],
      allowed_cpus: [0, 1, 2, 3],
    },
  };

  let toggleTheme;
  let latestHandlers;

  beforeEach(() => {
    jest.clearAllMocks();
    toggleTheme = jest.fn();
    useTheme.mockReturnValue({ theme: 'light', toggleTheme });

    fetchJob.mockResolvedValue({ summary: { ...defaultSummary } });
    fetchJobTimeseries.mockResolvedValue({
      series: { ...defaultSeries.series },
    });

    openJobStream.mockImplementation((_, handlers) => {
      latestHandlers = handlers;
      return { close: jest.fn() };
    });

    const store = {};
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: jest.fn((key) => store[key] ?? null),
        setItem: jest.fn((key, value) => {
          store[key] = value;
        }),
        removeItem: jest.fn((key) => {
          delete store[key];
        }),
        clear: jest.fn(() => {
          Object.keys(store).forEach((k) => delete store[k]);
        }),
      },
      configurable: true,
    });

    const localStore = {};
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn((key) => localStore[key] ?? null),
        setItem: jest.fn((key, value) => {
          localStore[key] = value;
        }),
        removeItem: jest.fn((key) => {
          delete localStore[key];
        }),
        clear: jest.fn(() => {
          Object.keys(localStore).forEach((k) => delete localStore[k]);
        }),
      },
      configurable: true,
    });

    delete window.location;
    window.location = { pathname: '/job/job-123', href: '' };
  });

  it('renders job summary, metrics, and navigation controls after loading', async () => {
    const user = userEvent.setup();
    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    expect(fetchJob).toHaveBeenCalledWith('job-123');
    expect(fetchJobTimeseries).toHaveBeenCalledWith('job-123');

    expect(screen.getByText(/Service Units:/i).textContent).toContain('123.456');
    expect(screen.getByText(/Average CPU Efficiency/i)).toBeInTheDocument();
    expect(screen.getByText(/Average Memory Usage/i)).toBeInTheDocument();

    const lastDataCall = DataTable.mock.calls[DataTable.mock.calls.length - 1];
    const dataRows = lastDataCall[0].rows;
    expect(dataRows).toHaveLength(2);

    await user.click(screen.getByTitle(/toggle dark mode/i));
    expect(toggleTheme).toHaveBeenCalled();

    await user.click(screen.getAllByText(/Back to Dashboard/i)[0]);
    expect(window.location.href).toBe('/dashboard');
  });

  it('shows an error view when fetching fails', async () => {
    fetchJob.mockRejectedValueOnce(new Error('boom'));

    const user = userEvent.setup();
    render(<JobDetails />);

    await screen.findByText(/Error/i);
    expect(screen.getByText('boom')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to dashboard/i }));
    expect(window.location.href).toBe('/dashboard');
  });

  it('merges SSE updates and persists job events', async () => {
    render(<JobDetails />);
    await screen.findByRole('heading', { name: 'Job Details' });

    expect(openJobStream).toHaveBeenCalledWith('job-123', expect.any(Object));
    expect(latestHandlers).toBeDefined();

    act(() => {
      latestHandlers.onMessage({
        event: 'job_end',
        job_id: 'job-123',
        t: 1_700_000_700,
        exit_status: 1,
        exit_reason: 'Failed',
      });
    });

    expect(window.sessionStorage.setItem).toHaveBeenCalled();
    const storageCall =
      window.sessionStorage.setItem.mock.calls[
        window.sessionStorage.setItem.mock.calls.length - 1
      ];
    const [, storedValue] = storageCall;
    const parsed = JSON.parse(storedValue);
    expect(parsed[0]).toMatchObject({ event: 'job_end', exit_status: 1 });

    act(() => {
      latestHandlers.onMessage({
        job_id: 'job-123',
        t: 1_700_000_800,
        rss_bytes_sum: 268_435_456,
        system_cpu_efficiency: 300,
      });
    });

    await waitFor(() => {
      const finalCall = DataTable.mock.calls[DataTable.mock.calls.length - 1];
      const rows = finalCall[0].rows;
      expect(rows.some((r) => r.t === 1_700_000_800)).toBe(true);
    });
  });

  it('shows a success status banner and resource recommendations based on utilisation', async () => {
    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    expect(screen.getByText(/Job succeeded/i)).toBeInTheDocument();
    expect(screen.getByText(/Success \(exit 0\)/i)).toBeInTheDocument();

    expect(screen.getByText(/Resource Recommendations/i)).toBeInTheDocument();
    expect(screen.getByText(/Auto-tuned from this run/i)).toBeInTheDocument();

    const marginInput = screen.getByRole('spinbutton');
    expect(marginInput).toHaveValue(10);

    expect(screen.getByText(/3 cores/i)).toBeInTheDocument();
    expect(screen.getByText(/2.0 GB/i)).toBeInTheDocument();

    const multiplierLines = screen.getAllByText(/Multiplier \(rounded\):/i);
    expect(multiplierLines.length).toBe(2);
  });

  it('shows failure reason and clamped recommendations when the job fails', async () => {
    render(<JobDetails />);
    await screen.findByRole('heading', { name: 'Job Details' });

    act(() => {
      latestHandlers.onMessage({
        event: 'job_end',
        job_id: 'job-123',
        t: 1_700_000_700,
        exit_status: 1,
        exit_reason: 'Failed',
      });
    });

    const failedTexts = await screen.findAllByText(/Job incomplete/i);
    expect(failedTexts.length).toBeGreaterThan(0);

    expect(screen.getByText(/Failed \(exit 1\)/i)).toBeInTheDocument();

    expect(
      screen.getByText(/exited with code 1 \(general error\)/i),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/we avoid suggesting lower resources/i),
    ).toBeInTheDocument();

    const multiplierLines = screen.getAllByText(/Multiplier \(rounded\):/i);
    expect(multiplierLines[0]).toHaveTextContent(/1\.50×/);
    expect(multiplierLines[1]).toHaveTextContent(/1\.50×/);
  });

  it('allows zooming via chart selection and shows a reset zoom button', async () => {
    const user = userEvent.setup();
    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    const firstChartCall = TimeSeriesChart.mock.calls[0][0];
    expect(typeof firstChartCall.onTimeRangeSelect).toBe('function');

    act(() => {
      firstChartCall.onTimeRangeSelect({
        min: 1_700_000_000,
        max: 1_700_000_050,
      });
    });

    const resetButtons = await screen.findAllByText(/Reset Zoom/i);
    expect(resetButtons.length).toBeGreaterThan(0);

    const initialCallCount = TimeSeriesChart.mock.calls.length;
    await user.click(resetButtons[0]);

    await waitFor(() => {
      expect(TimeSeriesChart.mock.calls.length).toBeGreaterThan(initialCallCount);
    });
  });

  it('calls window.print when Print Details is clicked', async () => {
    const user = userEvent.setup();
    window.print = jest.fn();

    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    await user.click(
      screen.getByRole('button', { name: /Print Details/i }),
    );
    expect(window.print).toHaveBeenCalled();
  });

  it('updates recommendation margin and persists it to localStorage', async () => {
    const user = userEvent.setup();
    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    const marginInput = screen.getByRole('spinbutton');
    await user.clear(marginInput);
    await user.type(marginInput, '20');

    await waitFor(() => {
      expect(window.localStorage.setItem).toHaveBeenCalledWith('recommendationMargin', '20');
    });
  });

  it('does not show recommendations when there is no timeseries data', async () => {
    fetchJobTimeseries.mockResolvedValueOnce({
      series: {
        t: [],
        rss_bytes_sum: [],
        system_cpu_efficiency: [],
        system_percpu_pct: [],
        allowed_cpus: [0, 1, 2, 3],
      },
    });

    render(<JobDetails />);

    await screen.findByRole('heading', { name: 'Job Details' });

    expect(screen.queryByText(/Resource Recommendations/i)).not.toBeInTheDocument();
  });
});
