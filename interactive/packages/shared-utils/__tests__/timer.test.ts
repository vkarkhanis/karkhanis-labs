import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { delay, debounce } from '../src/timer';

describe('delay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should resolve after the specified duration', async () => {
    const promise = delay(1000);
    let resolved = false;
    promise.then(() => {
      resolved = true;
    });

    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(999);
    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(resolved).toBe(true);
  });

  it('should resolve immediately for 0ms delay', async () => {
    const promise = delay(0);
    let resolved = false;
    promise.then(() => {
      resolved = true;
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(resolved).toBe(true);
  });
});

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should not call the function immediately', () => {
    const fn = vi.fn();
    const { call } = debounce(fn, 100);
    call();
    expect(fn).not.toHaveBeenCalled();
  });

  it('should call the function after the debounce period', () => {
    const fn = vi.fn();
    const { call } = debounce(fn, 100);
    call();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should reset the timer on subsequent calls', () => {
    const fn = vi.fn();
    const { call } = debounce(fn, 100);
    call();
    vi.advanceTimersByTime(50);
    call(); // reset timer
    vi.advanceTimersByTime(50);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(50);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should pass arguments to the debounced function', () => {
    const fn = vi.fn();
    const { call } = debounce(fn, 100);
    call('a', 'b');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledWith('a', 'b');
  });

  it('should use the latest arguments when debouncing', () => {
    const fn = vi.fn();
    const { call } = debounce(fn, 100);
    call('first');
    call('second');
    call('third');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('third');
  });

  it('should cancel pending invocation', () => {
    const fn = vi.fn();
    const { call, cancel } = debounce(fn, 100);
    call();
    cancel();
    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });

  it('should handle cancel when nothing is pending', () => {
    const fn = vi.fn();
    const { cancel } = debounce(fn, 100);
    // Should not throw
    cancel();
  });
});
