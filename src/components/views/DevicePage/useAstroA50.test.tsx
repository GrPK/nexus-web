import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AstroA50State } from '../../../api/astroA50';
import { ASTRO_A50_FAILED_KEY, ASTRO_A50_POLL_MS, useAstroA50 } from './useAstroA50';

const api = vi.hoisted(() => ({ fetchAstroA50: vi.fn() }));
vi.mock('../../../api/astroA50', () => api);

const st = (batteryPercent: number): AstroA50State => ({
  present: true, headsetConnected: true, batteryPercent, batteryState: 'discharging', firmware: [], noiseGateOptions: [], sleepOptions: [],
});

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

describe('useAstroA50', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    api.fetchAstroA50.mockResolvedValue(st(80));
  });
  afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

  const mount = async () => {
    const hook = renderHook(() => useAstroA50());
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    return hook;
  };

  it('loads on mount and polls', async () => {
    const { result } = await mount();
    expect(result.current.state?.batteryPercent).toBe(80);
    expect(api.fetchAstroA50).toHaveBeenCalledTimes(1);

    api.fetchAstroA50.mockResolvedValue(st(79));
    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS); });
    expect(api.fetchAstroA50).toHaveBeenCalledTimes(2);
    expect(result.current.state?.batteryPercent).toBe(79);
  });

  it('keeps the last state when a poll fails and clears the failure on the next good one', async () => {
    const { result } = await mount();
    api.fetchAstroA50.mockResolvedValueOnce(null);
    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS); });
    expect(result.current.loadFailed).toBe(true);
    expect(result.current.state?.batteryPercent).toBe(80);

    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS); });
    expect(result.current.loadFailed).toBe(false);
  });

  it('treats a rejected request like a failed poll', async () => {
    api.fetchAstroA50.mockRejectedValueOnce(new Error('offline'));
    const { result } = await mount();
    expect(result.current.loadFailed).toBe(true);
    expect(result.current.state).toBeNull();
  });

  it('does not start a second request while one is still open', async () => {
    const slow = deferred<AstroA50State>();
    api.fetchAstroA50.mockReturnValueOnce(slow.promise);
    const { result } = await mount();
    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS * 2); });
    expect(api.fetchAstroA50).toHaveBeenCalledTimes(1);

    await act(async () => { slow.resolve(st(50)); await vi.advanceTimersByTimeAsync(0); });
    expect(result.current.state?.batteryPercent).toBe(50);
  });

  it('stops polling and drops a late reply after unmount', async () => {
    const slow = deferred<AstroA50State>();
    api.fetchAstroA50.mockReturnValueOnce(slow.promise);
    const { result, unmount } = await mount();
    const signal = api.fetchAstroA50.mock.calls[0][0] as AbortSignal;
    unmount();
    expect(signal.aborted).toBe(true);

    await act(async () => { slow.resolve(st(10)); await vi.advanceTimersByTimeAsync(0); });
    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS * 2); });
    expect(result.current.state).toBeNull();
    expect(api.fetchAstroA50).toHaveBeenCalledTimes(1);
  });

  it('shows the state a write answers with', async () => {
    const { result } = await mount();
    let ok = false;
    await act(async () => { ok = await result.current.change(async () => st(42)); });

    expect(ok).toBe(true);
    expect(result.current.state?.batteryPercent).toBe(42);
    expect(result.current.failure).toBeNull();
  });

  it('reports a write the headset did not take, for a while', async () => {
    const { result } = await mount();
    let ok = true;
    await act(async () => { ok = await result.current.change(async () => null); });

    expect(ok).toBe(false);
    expect(result.current.failure).toBe(ASTRO_A50_FAILED_KEY);
    expect(result.current.state?.batteryPercent).toBe(80);
    await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(result.current.failure).toBeNull();
  });

  it('drops a poll that began before a write started', async () => {
    const { result } = await mount();
    const poll = deferred<AstroA50State>();
    api.fetchAstroA50.mockReturnValueOnce(poll.promise);
    await act(async () => { await vi.advanceTimersByTimeAsync(ASTRO_A50_POLL_MS); });
    await act(async () => { await result.current.change(async () => st(90)); });
    await act(async () => { poll.resolve(st(20)); await vi.advanceTimersByTimeAsync(0); });

    expect(result.current.state?.batteryPercent).toBe(90);
  });
});
