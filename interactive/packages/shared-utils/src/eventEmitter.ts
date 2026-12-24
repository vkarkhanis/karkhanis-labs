/**
 * A strongly-typed event emitter.
 *
 * Usage:
 * ```ts
 * type Events = {
 *   cardPlayed: { card: Card; playerIndex: number };
 *   turnChanged: { playerIndex: number };
 * };
 * const emitter = new TypedEventEmitter<Events>();
 * emitter.on('cardPlayed', (data) => { ... });
 * emitter.emit('cardPlayed', { card, playerIndex: 0 });
 * ```
 */
export type EventHandler<T> = (data: T) => void;

export class TypedEventEmitter<TEvents extends Record<string, unknown>> {
  private listeners: {
    [K in keyof TEvents]?: Set<EventHandler<TEvents[K]>>;
  } = {};

  /**
   * Subscribe to an event.
   * @returns An unsubscribe function.
   */
  on<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    if (!this.listeners[event]) {
      this.listeners[event] = new Set();
    }
    this.listeners[event]!.add(handler);

    return () => {
      this.off(event, handler);
    };
  }

  /**
   * Subscribe to an event, but only fire once.
   */
  once<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    const wrappedHandler: EventHandler<TEvents[K]> = (data) => {
      this.off(event, wrappedHandler);
      handler(data);
    };

    return this.on(event, wrappedHandler);
  }

  /**
   * Unsubscribe a specific handler from an event.
   */
  off<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): void {
    this.listeners[event]?.delete(handler);
  }

  /**
   * Emit an event, calling all registered handlers.
   */
  emit<K extends keyof TEvents>(event: K, data: TEvents[K]): void {
    const handlers = this.listeners[event];
    if (handlers) {
      for (const handler of handlers) {
        handler(data);
      }
    }
  }

  /**
   * Remove all listeners for a specific event, or all events if none specified.
   */
  removeAllListeners<K extends keyof TEvents>(event?: K): void {
    if (event) {
      delete this.listeners[event];
    } else {
      this.listeners = {};
    }
  }

  /**
   * Get the number of listeners for a specific event.
   */
  listenerCount<K extends keyof TEvents>(event: K): number {
    return this.listeners[event]?.size ?? 0;
  }
}
