import {
  API_BASE,
  openJobsOverviewStream,
  openJobStream,
  postJobsBulkFile,
  postJobsBulkArray,
  submitJobStart,
  fetchJob,
  fetchJobTimeseries,
  fetchJobsOverview,
  fetchDashboardKpis,
  fetchCpuEfficiencySeries,
  fetchMemoryUtilizationSeries,
  fetchUserNotifications,
  markNotificationsRead,
} from '../api';
import { openSSE } from '../sse';

jest.mock('../sse', () => ({
  openSSE: jest.fn(),
}));

describe('api helpers', () => {
  let fetchMock;
  let getTokenMock;
  let warnSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    fetchMock = jest.fn();
    global.fetch = fetchMock;

    getTokenMock = jest.fn(({ skipCache } = {}) => Promise.resolve(skipCache ? 'fresh-token' : 'token-123'));
    window.Clerk = { session: { getToken: getTokenMock } };

    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('opens overview stream via openSSE', () => {
    const handlers = { onMessage: jest.fn() };
    openSSE.mockReturnValue({ close: jest.fn() });

    const stream = openJobsOverviewStream(handlers);

    expect(openSSE).toHaveBeenCalledWith(
      `${API_BASE}/jobs/stream`,
      expect.objectContaining({
        onMessage: handlers.onMessage,
        heartbeatTimeoutMs: 300000,
      }),
    );

    expect(stream).toEqual(expect.objectContaining({ close: expect.any(Function) }));
  });

  it('opens overview stream with default handlers', () => {
    openSSE.mockReturnValue({ close: jest.fn() });

    const stream = openJobsOverviewStream();

    expect(openSSE).toHaveBeenCalledWith(
      `${API_BASE}/jobs/stream`,
      expect.objectContaining({
        heartbeatTimeoutMs: 300000,
      }),
    );
    expect(stream).toEqual(expect.objectContaining({ close: expect.any(Function) }));
  });

  it('opens job stream for encoded ids', () => {
    const handlers = { onOpen: jest.fn() };
    openSSE.mockReturnValue({ close: jest.fn() });

    openJobStream('job/abc', handlers);
    
    expect(openSSE).toHaveBeenCalledWith(
      `${API_BASE}/jobs/job%2Fabc/stream`,
      expect.objectContaining({
        onOpen: handlers.onOpen,
        heartbeatTimeoutMs: 0,
      }),
    );
  });

  it('opens job stream with default handlers', () => {
    openSSE.mockReturnValue({ close: jest.fn() });

    const stream = openJobStream('job-xyz');

    expect(openSSE).toHaveBeenCalledWith(
      `${API_BASE}/jobs/job-xyz/stream`,
      expect.objectContaining({
        heartbeatTimeoutMs: 0,
      }),
    );
    expect(stream).toEqual(expect.objectContaining({ close: expect.any(Function) }));
  });

  it('uploads NDJSON files with auth header', async () => {
    const mockResponse = { ok: true, json: jest.fn().mockResolvedValue({ inserted: 2 }) };
    fetchMock.mockResolvedValue(mockResponse);

    const file = { text: jest.fn().mockResolvedValue('line-one\nline-two') };
    const result = await postJobsBulkFile(file);

    expect(result).toEqual({ inserted: 2 });
    expect(file.text).toHaveBeenCalledTimes(1);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE}/ingest/buffer/bulk`);
    expect(options.method).toBe('POST');
    expect(options.headers).toMatchObject({
      'Content-Type': 'text/plain',
      Authorization: 'Bearer token-123',
    });
    expect(options.body).toBe('line-one\nline-two');
  });

  it('throws when postJobsBulkFile fails', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
    });

    const file = { text: jest.fn().mockResolvedValue('bad-line') };

    await expect(postJobsBulkFile(file)).rejects.toThrow('/ingest/buffer/bulk failed: 500');
  });

  it('throws detailed error when bulk array upload fails', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      text: jest.fn().mockResolvedValue('bad'),
    });

    await expect(postJobsBulkArray([{ id: 1 }], 'secret-token')).rejects.toThrow('Bulk insert failed: 500 bad');

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Ingest-Token': 'secret-token',
    });
  });

  it('submits job start payload successfully', async () => {
    const jsonSpy = jest.fn().mockResolvedValue({ inserted: 1, mode: 'single' });
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: jsonSpy,
    });

    const payload = { job_id: 'abc', user_id: 'u1' };
    const result = await submitJobStart(payload);

    expect(result).toEqual({ inserted: 1, mode: 'single' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE}/ingest/buffer/record`);
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  it('throws when submitJobStart fails', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      text: jest.fn().mockResolvedValue('oops'),
    });

    await expect(submitJobStart({ job_id: 'fail' })).rejects.toThrow('Job submission failed: 400 oops');
  });

  it('retries fetchJob once after 403 and refreshes token', async () => {
    const firstRes = { ok: false, status: 403 };
    const secondRes = { ok: true, status: 200, json: jest.fn().mockResolvedValue({ summary: { job_id: 'abc' } }) };
    fetchMock.mockResolvedValueOnce(firstRes).mockResolvedValueOnce(secondRes);

    const data = await fetchJob('abc');

    expect(data).toEqual({ summary: { job_id: 'abc' } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getTokenMock).toHaveBeenCalledTimes(2);
    expect(getTokenMock.mock.calls[1][0]).toMatchObject({ skipCache: true });

    const secondHeaders = fetchMock.mock.calls[1][1].headers;
    expect(secondHeaders.Authorization).toBe('Bearer fresh-token');
  });

  it('fetchJob works without Clerk and omits auth header', async () => {
    const jsonSpy = jest.fn().mockResolvedValue({ summary: { job_id: 'no-auth' } });
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: jsonSpy,
    });

    delete window.Clerk;

    const data = await fetchJob('no-auth');

    expect(data).toEqual({ summary: { job_id: 'no-auth' } });
    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });

  it('returns friendly payload when timeseries endpoint responds 404', async () => {
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    fetchMock.mockResolvedValue({ status: 404, ok: false });

    const result = await fetchJobTimeseries('job-42');

    expect(result.job_id).toBe('job-42');
    expect(result.note).toMatch(/starting soon/i);
    expect(result.series).toEqual({
      t: [],
      rss_bytes_sum: [],
      n_procs: [],
      allowed_cpus: [],
      system_cpu_efficiency: [],
      system_percpu_pct: [],
    });

    infoSpy.mockRestore();
  });

  it('throws when timeseries endpoint responds with non-404 error', async () => {
    fetchMock.mockResolvedValue({
      status: 500,
      ok: false,
    });

    await expect(fetchJobTimeseries('job-err')).rejects.toThrow('Timeseries failed: 500');
  });

  it('builds query string for jobs overview', async () => {
    const overview = { items: [], page: 2 };
    fetchMock.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue(overview) });

    const params = {
      project: 'p',
      queue: 'work',
      status: 'running',
      page: 2,
      page_size: 5,
      sort_by: 'queue',
      sort_dir: 'asc',
    };
    const result = await fetchJobsOverview(params);

    expect(result).toEqual(overview);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toContain('project=p');
    expect(calledUrl).toContain('queue=work');
    expect(calledUrl).toContain('status=running');
    expect(calledUrl).toContain('page=2');
    expect(calledUrl).toContain('page_size=5');
    expect(calledUrl).toContain('sort_by=queue');
    expect(calledUrl).toContain('sort_dir=asc');
  });

  it('fetches dashboard KPIs', async () => {
    const payload = { jobs: 10 };
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(payload),
    });

    const result = await fetchDashboardKpis();

    expect(result).toEqual(payload);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toBe(`${API_BASE}/jobs/kpis`);
  });

  it('fetches CPU efficiency series', async () => {
    const payload = { series: [] };
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(payload),
    });

    const result = await fetchCpuEfficiencySeries();

    expect(result).toEqual(payload);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toBe(`${API_BASE}/jobs/metrics/cpu-efficiency`);
  });

  it('fetches memory utilization series', async () => {
    const payload = { series: [] };
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(payload),
    });

    const result = await fetchMemoryUtilizationSeries();

    expect(result).toEqual(payload);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toBe(`${API_BASE}/jobs/metrics/memory-utilization`);
  });

  it('clamps notification limit and returns JSON', async () => {
    const notifications = { items: [{ id: 1 }] };
    fetchMock.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue(notifications) });

    const result = await fetchUserNotifications({ limit: 999 });

    expect(result).toEqual(notifications);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toBe(`${API_BASE}/jobs/notifications?limit=50`);
  });

  it('uses default limit when fetching notifications', async () => {
    const notifications = { items: [] };
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(notifications),
    });

    const result = await fetchUserNotifications();

    expect(result).toEqual(notifications);
    const calledUrl = fetchMock.mock.calls[0][0];
    expect(calledUrl).toBe(`${API_BASE}/jobs/notifications?limit=10`);
  });

  it('marks notifications as read via POST', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue({ status: 'ok' }) });

    const result = await markNotificationsRead();

    expect(result).toEqual({ status: 'ok' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE}/jobs/notifications/mark-read`);
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
  });

  it('throws when markNotificationsRead fails', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
    });

    await expect(markNotificationsRead()).rejects.toThrow('/jobs/notifications/mark-read failed: 500');
  });
});
