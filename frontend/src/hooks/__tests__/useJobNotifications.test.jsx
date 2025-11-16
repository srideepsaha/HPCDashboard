import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { useJobNotifications } from '../useJobNotifications';

jest.mock('@clerk/clerk-react', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../api', () => ({
  openJobsOverviewStream: jest.fn(),
}));

const { useAuth } = require('@clerk/clerk-react');
const { openJobsOverviewStream } = require('../../api');

describe('useJobNotifications', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Date, 'now').mockReturnValue(123456789);
    useAuth.mockReturnValue({ isSignedIn: true });
    openJobsOverviewStream.mockResolvedValue({ close: jest.fn() });
    global.Notification = function Notification() { };
    Notification.permission = 'default';
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    delete global.Notification;
  });

  const emitMessage = async (hookResult, payload) => {
    const call = openJobsOverviewStream.mock.calls.at(-1)?.[0];
    await act(async () => {
      call.onMessage(payload);
    });
    return hookResult.current.events;
  };

  it('does nothing when user is signed out', () => {
    useAuth.mockReturnValue({ isSignedIn: false });

    const { result } = renderHook(() => useJobNotifications());

    expect(result.current.events).toEqual([]);
    expect(openJobsOverviewStream).not.toHaveBeenCalled();
  });

  it('subscribes to SSE and stores unique events with timestamps', async () => {
    const { result } = renderHook(() => useJobNotifications());

    const evt = await emitMessage(result, { job_id: '123', queue: 'ga', project: 'p1' });

    expect(openJobsOverviewStream).toHaveBeenCalledTimes(1);
    expect(evt).toEqual([
      expect.objectContaining({ job_id: '123', queue: 'ga', project: 'p1', at: 123456789 }),
    ]);
  });

  it('ignores duplicate job_ids and allows dismiss/dismissAll', async () => {
    const { result } = renderHook(() => useJobNotifications());

    await emitMessage(result, { job_id: 'dup', queue: 'ga' });
    await emitMessage(result, { job_id: 'dup', queue: 'ga' });

    expect(result.current.events).toHaveLength(1);

    act(() => result.current.dismiss('dup'));
    expect(result.current.events).toHaveLength(0);

    await emitMessage(result, { job_id: 'a', queue: 'x' });
    await emitMessage(result, { job_id: 'b', queue: 'y' });

    act(() => result.current.dismissAll());
    expect(result.current.events).toEqual([]);
  });

  it('cleans up subscription on unmount', async () => {
    const close = jest.fn();
    openJobsOverviewStream.mockResolvedValue({ close });

    const { unmount } = renderHook(() => useJobNotifications());

    await act(async () => {
      jest.runAllTimers();
    });

    unmount();
    expect(close).toHaveBeenCalled();
  });
});