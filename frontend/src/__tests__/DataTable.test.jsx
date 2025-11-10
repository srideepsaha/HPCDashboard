/* eslint-disable testing-library/no-container */
/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { render, screen } from '@testing-library/react';
import DataTable from '../components/DataTable';

describe('DataTable', () => {
  it('renders nothing when rows is undefined', () => {
    const { container } = render(<DataTable />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when rows is empty array', () => {
    const { container } = render(<DataTable rows={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders table headers', () => {
    const rows = [{ event: 'job_start', t: 1234567890, job_id: 'test.job' }];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Timestamp')).toBeInTheDocument();
    expect(screen.getByText('Job ID')).toBeInTheDocument();
  });

  it('renders job_start event with green badge', () => {
    const rows = [
      {
        event: 'job_start',
        t: 1234567890,
        job_id: 'test.job',
        user_id: 'user1',
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('Job Start')).toBeInTheDocument();
    const badge = screen.getByText('Job Start');
    expect(badge.className).toContain('bg-green-100');
  });

  it('renders job_end event with blue badge', () => {
    const rows = [
      {
        event: 'job_end',
        t: 1234567890,
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('Job End')).toBeInTheDocument();
    const badge = screen.getByText('Job End');
    expect(badge.className).toContain('bg-blue-100');
  });

  it('formats timestamp correctly', () => {
    const rows = [
      {
        event: 'job_start',
        t: 1609459200, // 2021-01-01 00:00:00 UTC
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    // Should format as locale date string
    const timestamp = screen.getByText(/2021/);
    expect(timestamp).toBeInTheDocument();
  });

  it('displays em dash for missing values', () => {
    const rows = [
      {
        event: 'job_start',
        t: 1234567890,
        job_id: 'test.job',
        user_id: null,
        queue: undefined,
        project: '',
      },
    ];

    const { container } = render(<DataTable rows={rows} />);

    // Em dashes should be present for null/undefined/empty values
    const emDashes = container.querySelectorAll('td');
    const dashCount = Array.from(emDashes).filter((td) => td.textContent === '—').length;
    expect(dashCount).toBeGreaterThan(0);
  });

  it('formats CPU efficiency percentage', () => {
    const rows = [
      {
        t: 1234567890,
        cpu_eff_pct: 75.5678,
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('75.6%')).toBeInTheDocument();
  });

  it('formats system CPU efficiency as ratio', () => {
    const rows = [
      {
        t: 1234567890,
        system_cpu_efficiency: 3.456,
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('3.5')).toBeInTheDocument();
  });

  it('formats array values', () => {
    const rows = [
      {
        t: 1234567890,
        allowed_cpus: [0, 1, 2, 3],
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    // Array values are formatted with .toFixed(1) for numbers
    expect(screen.getByText('[0.0, 1.0, 2.0, 3.0]')).toBeInTheDocument();
  });

  it('formats array with decimal values', () => {
    const rows = [
      {
        t: 1234567890,
        system_percpu_pct: [45.6, 67.8, 12.3],
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('[45.6, 67.8, 12.3]')).toBeInTheDocument();
  });

  it('applies green background to job_start rows', () => {
    const rows = [
      {
        event: 'job_start',
        t: 1234567890,
        job_id: 'test.job',
      },
    ];

    const { container } = render(<DataTable rows={rows} />);

    const row = container.querySelector('tbody tr');
    expect(row.className).toContain('bg-green-50');
  });

  it('applies blue background to job_end rows', () => {
    const rows = [
      {
        event: 'job_end',
        t: 1234567890,
        job_id: 'test.job',
      },
    ];

    const { container } = render(<DataTable rows={rows} />);

    const row = container.querySelector('tbody tr');
    expect(row.className).toContain('bg-blue-50');
  });

  it('renders multiple rows', () => {
    const rows = [
      { event: 'job_start', t: 1234567890, job_id: 'job1' },
      { t: 1234567891, job_id: 'job1', cpu_eff_pct: 50 },
      { t: 1234567892, job_id: 'job1', cpu_eff_pct: 60 },
      { event: 'job_end', t: 1234567893, job_id: 'job1' },
    ];

    const { container } = render(<DataTable rows={rows} />);

    const tableRows = container.querySelectorAll('tbody tr');
    expect(tableRows).toHaveLength(4);
  });

  it('displays all metadata fields', () => {
    const rows = [
      {
        event: 'job_start',
        t: 1234567890,
        user_id: 'testuser',
        job_id: 'test.job',
        queue: 'normal',
        job_name: 'TestJob',
        project: 'proj001',
        booked_walltime: '01:00:00',
        booked_walltime_sec: 3600,
        booked_mem: '4gb',
        booked_mem_bytes: 4294967296,
      },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('testuser')).toBeInTheDocument();
    expect(screen.getByText('test.job')).toBeInTheDocument();
    expect(screen.getByText('normal')).toBeInTheDocument();
    expect(screen.getByText('TestJob')).toBeInTheDocument();
    expect(screen.getByText('proj001')).toBeInTheDocument();
    expect(screen.getByText('01:00:00')).toBeInTheDocument();
    expect(screen.getByText('3600')).toBeInTheDocument();
    expect(screen.getByText('4gb')).toBeInTheDocument();
    expect(screen.getByText('4294967296')).toBeInTheDocument();
  });

  it('handles invalid timestamp gracefully', () => {
    const rows = [
      {
        event: 'job_start',
        t: 'invalid',
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    // The timestamp column should have an em dash
    const cells = screen.getAllByText('—');
    expect(cells.length).toBeGreaterThan(0);
  });

  it('handles non-numeric CPU efficiency', () => {
    const rows = [
      {
        t: 1234567890,
        cpu_eff_pct: null,
        job_id: 'test.job',
      },
    ];

    render(<DataTable rows={rows} />);

    // Should render em dash for null/non-finite values
    const cells = screen.getAllByText('—');
    expect(cells.length).toBeGreaterThan(0);
  });

  it('renders table with scrollable container', () => {
    const rows = [{ event: 'job_start', t: 1234567890, job_id: 'test.job' }];

    const { container } = render(<DataTable rows={rows} />);

    const scrollContainer = container.querySelector('.overflow-x-auto');
    expect(scrollContainer).toBeInTheDocument();
  });

  it('applies border to table rows', () => {
    const rows = [
      { t: 1234567890, job_id: 'job1' },
      { t: 1234567891, job_id: 'job1' },
    ];

    const { container } = render(<DataTable rows={rows} />);

    const tableRows = container.querySelectorAll('tbody tr');
    tableRows.forEach((row) => {
      expect(row.className).toContain('border-t');
    });
  });

  it('handles mixed event and sample rows', () => {
    const rows = [
      { event: 'job_start', t: 1234567890, job_id: 'job1' },
      { t: 1234567891, job_id: 'job1', cpu_eff_pct: 45.5, rss_bytes_sum: 1000000 },
      { t: 1234567892, job_id: 'job1', cpu_eff_pct: 55.5, rss_bytes_sum: 2000000 },
      { event: 'job_end', t: 1234567893, job_id: 'job1' },
    ];

    render(<DataTable rows={rows} />);

    expect(screen.getByText('Job Start')).toBeInTheDocument();
    expect(screen.getByText('Job End')).toBeInTheDocument();
    expect(screen.getByText('45.5%')).toBeInTheDocument();
    expect(screen.getByText('55.5%')).toBeInTheDocument();
  });
});
