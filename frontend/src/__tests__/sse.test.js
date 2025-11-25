import { waitFor } from '@testing-library/react';
import { openSSE } from '../sse';

describe('openSSE', () => {
  let fetchMock;
  let originalFetch;
  let originalClerk;
  let abortFn;

  beforeAll(() => {
    originalFetch = global.fetch;
    originalClerk = window.Clerk;

    const { TextEncoder, TextDecoder } = require('util');
    if (!global.TextEncoder) global.TextEncoder = TextEncoder;
    if (!global.TextDecoder) global.TextDecoder = TextDecoder;
  });

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock;

    abortFn = jest.fn();
    const MockAbortController = function MockAbortController() {
      this.signal = {};
      this.abort = abortFn;
    };
    global.AbortController = MockAbortController;

    window.Clerk = {
      load: jest.fn().mockResolvedValue(),
      session: {
        getToken: jest.fn(({ skipCache } = {}) =>
          Promise.resolve(skipCache ? 'fresh-token' : 'token-123')
        ),
      },
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    window.Clerk = originalClerk;
    jest.clearAllMocks();
  });

  it('attaches Authorization header when Clerk returns a token', async () => {
    const encoder = new TextEncoder();
    const reader = {
      read: jest.fn().mockResolvedValueOnce({
        value: encoder.encode('data: {"ok":true}\n\n'),
        done: true,
      }),
      cancel: jest.fn(),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      body: { getReader: () => reader },
    });

    openSSE('/stream', { heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledTimes(1)
    );

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer fresh-token');
    expect(options.headers.Accept).toBe('text/event-stream');
  });

  it('omits Authorization header when Clerk is not available', async () => {
    window.Clerk = undefined;

    const encoder = new TextEncoder();
    const reader = {
      read: jest.fn().mockResolvedValueOnce({
        value: encoder.encode('data: {"ok":true}\n\n'),
        done: true,
      }),
      cancel: jest.fn(),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      body: { getReader: () => reader },
    });

    openSSE('/stream', { heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledTimes(1)
    );

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });

  it('handles token retrieval failure gracefully and sends no Authorization header', async () => {
    window.Clerk = {
      load: jest.fn().mockResolvedValue(),
      session: {
        getToken: jest.fn().mockRejectedValue(new Error('fail')),
      },
    };

    const encoder = new TextEncoder();
    const reader = {
      read: jest.fn().mockResolvedValueOnce({
        value: encoder.encode('data: {"ok":true}\n\n'),
        done: true,
      }),
      cancel: jest.fn(),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      body: { getReader: () => reader },
    });

    openSSE('/stream', { heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledTimes(1)
    );

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });

  it('parses SSE JSON event and calls onOpen and onMessage with metadata', async () => {
    const encoder = new TextEncoder();
    const payload = 'id: 123\nevent: custom\ndata: {"foo":1}\n\n';
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ value: encoder.encode(payload), done: false })
        .mockResolvedValueOnce({ value: undefined, done: true }),
      cancel: jest.fn(),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      body: { getReader: () => reader },
    });

    const onOpen = jest.fn();
    const onMessage = jest.fn();

    openSSE('/stream', { onOpen, onMessage, heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(onOpen).toHaveBeenCalled()
    );

    await waitFor(() =>
      expect(onMessage).toHaveBeenCalledTimes(1)
    );

    expect(onMessage).toHaveBeenCalledWith(
      { foo: 1 },
      expect.objectContaining({ event: 'custom', id: '123' })
    );
  });

  it('ignores non-JSON payloads without calling onMessage', async () => {
    const encoder = new TextEncoder();
    const payload = 'data: not-json\n\n';
    const reader = {
      read: jest
        .fn()
        .mockResolvedValueOnce({ value: encoder.encode(payload), done: false })
        .mockResolvedValueOnce({ value: undefined, done: true }),
      cancel: jest.fn(),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      body: { getReader: () => reader },
    });

    const onMessage = jest.fn();
    openSSE('/stream', { onMessage, heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledTimes(1)
    );

    expect(onMessage).not.toHaveBeenCalled();
  });

  it('invokes onError when response is not ok and attempts reconnect', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 500, body: null })
      .mockResolvedValueOnce({ ok: false, status: 500, body: null });

    const onError = jest.fn();

    openSSE('/stream', { onError, heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(onError).toHaveBeenCalled()
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalled()
    );
  });

  it('close() can be called after an error without throwing', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'));

    const onError = jest.fn();
    const stream = openSSE('/stream', { onError, heartbeatTimeoutMs: 0 });

    await waitFor(() =>
      expect(onError).toHaveBeenCalled()
    );

    expect(() => stream.close()).not.toThrow();
  });
});
