// Event Collaboration / Messaging System
// Enables real-time updates and event-driven architecture

export type EventType =
  | 'document.uploaded'
  | 'document.processing'
  | 'document.completed'
  | 'document.failed'
  | 'extraction.started'
  | 'extraction.progress'
  | 'extraction.completed'
  | 'extraction.failed'
  | 'system.error'
  | 'system.notification';

export interface Event<T = any> {
  type: EventType;
  payload: T;
  timestamp: number;
  id: string;
}

export type EventHandler<T = any> = (event: Event<T>) => void | Promise<void>;

class EventBus {
  private handlers: Map<EventType, Set<EventHandler>> = new Map();
  private eventHistory: Event[] = [];
  private readonly MAX_HISTORY = 100;

  /**
   * Subscribe to an event type
   */
  on<T = any>(eventType: EventType, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }

    this.handlers.get(eventType)!.add(handler as EventHandler);

    // Return unsubscribe function
    return () => this.off(eventType, handler);
  }

  /**
   * Subscribe to an event type once
   */
  once<T = any>(eventType: EventType, handler: EventHandler<T>): () => void {
    const wrappedHandler = async (event: Event<T>) => {
      this.off(eventType, wrappedHandler as EventHandler);
      await handler(event);
    };

    return this.on(eventType, wrappedHandler as EventHandler<T>);
  }

  /**
   * Unsubscribe from an event type
   */
  off<T = any>(eventType: EventType, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      handlers.delete(handler as EventHandler);
    }
  }

  /**
   * Emit an event
   */
  async emit<T = any>(eventType: EventType, payload: T): Promise<void> {
    const event: Event<T> = {
      type: eventType,
      payload,
      timestamp: Date.now(),
      id: `${eventType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    // Store in history
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.MAX_HISTORY) {
      this.eventHistory.shift();
    }

    // Execute all handlers for this event type
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const promises = Array.from(handlers).map(handler => {
        try {
          return Promise.resolve(handler(event));
        } catch (error) {
          console.error(`Error in event handler for ${eventType}:`, error);
          return Promise.resolve();
        }
      });

      await Promise.all(promises);
    }
  }

  /**
   * Get event history
   */
  getHistory(eventType?: EventType, limit: number = 50): Event[] {
    let history = this.eventHistory;
    
    if (eventType) {
      history = history.filter(e => e.type === eventType);
    }
    
    return history.slice(-limit);
  }

  /**
   * Clear all event handlers
   */
  clear(): void {
    this.handlers.clear();
  }

  /**
   * Get count of active handlers
   */
  getHandlerCount(eventType?: EventType): number {
    if (eventType) {
      return this.handlers.get(eventType)?.size || 0;
    }
    
    return Array.from(this.handlers.values())
      .reduce((sum, handlers) => sum + handlers.size, 0);
  }
}

// Singleton instance
export const eventBus = new EventBus();

// WebSocket connection for real-time updates from backend
class WebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectInterval: number = 5000;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private url: string;

  constructor(url: string) {
    this.url = url;
  }

  connect(): void {
    if (typeof window === 'undefined') return; // Don't run on server

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // Emit event through event bus
          if (data.type && data.payload !== undefined) {
            eventBus.emit(data.type as EventType, data.payload);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.scheduleReconnect();
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;

    this.reconnectTimer = setTimeout(() => {
      console.log('Attempting to reconnect WebSocket...');
      this.connect();
    }, this.reconnectInterval);
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(event: Event): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(event));
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// WebSocket client instance (configure URL from environment)
const getWsUrl = () => {
  try {
    return import.meta.env?.VITE_WS_URL || 'ws://localhost:8080/ws';
  } catch {
    return 'ws://localhost:8080/ws';
  }
};

let wsClientInstance: WebSocketClient | null = null;

export const wsClient = {
  connect: () => {
    if (!wsClientInstance) {
      wsClientInstance = new WebSocketClient(getWsUrl());
    }
    wsClientInstance.connect();
  },
  disconnect: () => {
    if (wsClientInstance) {
      wsClientInstance.disconnect();
    }
  },
  send: (event: Event) => {
    if (wsClientInstance) {
      wsClientInstance.send(event);
    }
  },
  isConnected: () => {
    return wsClientInstance ? wsClientInstance.isConnected() : false;
  },
};

// Auto-connect if in browser
if (typeof window !== 'undefined') {
  // Delay connection to ensure environment is ready
  setTimeout(() => {
    wsClient.connect();
  }, 0);
}

// Convenience functions for common events
export const emitDocumentEvent = (
  status: 'uploaded' | 'processing' | 'completed' | 'failed',
  documentId: string,
  metadata?: Record<string, any>
) => {
  eventBus.emit(`document.${status}` as EventType, {
    documentId,
    ...metadata,
  });
};

export const emitExtractionEvent = (
  status: 'started' | 'progress' | 'completed' | 'failed',
  documentId: string,
  metadata?: Record<string, any>
) => {
  eventBus.emit(`extraction.${status}` as EventType, {
    documentId,
    ...metadata,
  });
};

export const emitSystemEvent = (
  type: 'error' | 'notification',
  message: string,
  metadata?: Record<string, any>
) => {
  eventBus.emit(`system.${type}` as EventType, {
    message,
    ...metadata,
  });
};
