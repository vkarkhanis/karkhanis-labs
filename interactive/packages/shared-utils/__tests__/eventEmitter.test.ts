import { describe, it, expect, vi } from 'vitest';
import { TypedEventEmitter } from '../src/eventEmitter';

type TestEvents = {
  hello: { name: string };
  count: { value: number };
  empty: undefined;
};

describe('TypedEventEmitter', () => {
  it('should call handler when event is emitted', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler = vi.fn();
    emitter.on('hello', handler);
    emitter.emit('hello', { name: 'world' });
    expect(handler).toHaveBeenCalledWith({ name: 'world' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('should support multiple handlers for the same event', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    emitter.on('hello', handler1);
    emitter.on('hello', handler2);
    emitter.emit('hello', { name: 'test' });
    expect(handler1).toHaveBeenCalledTimes(1);
    expect(handler2).toHaveBeenCalledTimes(1);
  });

  it('should not call handler after unsubscribing via returned function', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler = vi.fn();
    const unsub = emitter.on('hello', handler);
    unsub();
    emitter.emit('hello', { name: 'test' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('should not call handler after off()', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler = vi.fn();
    emitter.on('hello', handler);
    emitter.off('hello', handler);
    emitter.emit('hello', { name: 'test' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('should handle off() for a handler that was never registered', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler = vi.fn();
    // Should not throw
    emitter.off('hello', handler);
  });

  it('should handle emit for event with no listeners', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    // Should not throw
    emitter.emit('hello', { name: 'nobody' });
  });

  describe('once', () => {
    it('should call handler only once', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      const handler = vi.fn();
      emitter.once('count', handler);
      emitter.emit('count', { value: 1 });
      emitter.emit('count', { value: 2 });
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ value: 1 });
    });

    it('should return an unsubscribe function that works before first emit', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      const handler = vi.fn();
      const unsub = emitter.once('count', handler);
      unsub();
      emitter.emit('count', { value: 1 });
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('removeAllListeners', () => {
    it('should remove all listeners for a specific event', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      const h1 = vi.fn();
      const h2 = vi.fn();
      const h3 = vi.fn();
      emitter.on('hello', h1);
      emitter.on('hello', h2);
      emitter.on('count', h3);

      emitter.removeAllListeners('hello');
      emitter.emit('hello', { name: 'test' });
      emitter.emit('count', { value: 1 });

      expect(h1).not.toHaveBeenCalled();
      expect(h2).not.toHaveBeenCalled();
      expect(h3).toHaveBeenCalledTimes(1);
    });

    it('should remove all listeners for all events when called without argument', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      const h1 = vi.fn();
      const h2 = vi.fn();
      emitter.on('hello', h1);
      emitter.on('count', h2);

      emitter.removeAllListeners();
      emitter.emit('hello', { name: 'test' });
      emitter.emit('count', { value: 1 });

      expect(h1).not.toHaveBeenCalled();
      expect(h2).not.toHaveBeenCalled();
    });
  });

  describe('listenerCount', () => {
    it('should return 0 for event with no listeners', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      expect(emitter.listenerCount('hello')).toBe(0);
    });

    it('should return correct count after adding listeners', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      emitter.on('hello', vi.fn());
      emitter.on('hello', vi.fn());
      expect(emitter.listenerCount('hello')).toBe(2);
    });

    it('should return correct count after removing a listener', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      const handler = vi.fn();
      emitter.on('hello', handler);
      emitter.on('hello', vi.fn());
      emitter.off('hello', handler);
      expect(emitter.listenerCount('hello')).toBe(1);
    });

    it('should return 0 after removeAllListeners for that event', () => {
      const emitter = new TypedEventEmitter<TestEvents>();
      emitter.on('hello', vi.fn());
      emitter.removeAllListeners('hello');
      expect(emitter.listenerCount('hello')).toBe(0);
    });
  });

  it('should handle undefined event data', () => {
    const emitter = new TypedEventEmitter<TestEvents>();
    const handler = vi.fn();
    emitter.on('empty', handler);
    emitter.emit('empty', undefined);
    expect(handler).toHaveBeenCalledWith(undefined);
  });
});
