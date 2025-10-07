// Production Monitoring and Instrumentation

export interface MetricData {
  name: string;
  value: number;
  timestamp: number;
  tags?: Record<string, string>;
}

export interface LogEntry {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  timestamp: number;
  context?: Record<string, any>;
  error?: Error;
}

class MonitoringService {
  private metrics: MetricData[] = [];
  private logs: LogEntry[] = [];
  private readonly MAX_METRICS = 1000;
  private readonly MAX_LOGS = 500;

  /**
   * Record a metric for monitoring
   */
  recordMetric(name: string, value: number, tags?: Record<string, string>) {
    const metric: MetricData = {
      name,
      value,
      timestamp: Date.now(),
      tags,
    };

    this.metrics.push(metric);

    // Keep only recent metrics
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics.shift();
    }

    // In production, send to monitoring service (Prometheus, DataDog, etc.)
    this.sendToMonitoringService(metric);
  }

  /**
   * Log an event
   */
  log(level: LogEntry['level'], message: string, context?: Record<string, any>, error?: Error) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      context,
      error,
    };

    this.logs.push(entry);

    // Keep only recent logs
    if (this.logs.length > this.MAX_LOGS) {
      this.logs.shift();
    }

    // Console output in development
    try {
      if (import.meta.env?.DEV) {
        const logFn = console[level] || console.log;
        logFn(`[${level.toUpperCase()}] ${message}`, context || '', error || '');
      }
    } catch {
      // Fallback to console in case env is not available
      const logFn = console[level] || console.log;
      logFn(`[${level.toUpperCase()}] ${message}`, context || '', error || '');
    }

    // In production, send to logging service (ELK, Splunk, CloudWatch, etc.)
    this.sendToLoggingService(entry);
  }

  /**
   * Track timing of an operation
   */
  async trackTiming<T>(
    operation: string,
    fn: () => Promise<T>,
    tags?: Record<string, string>
  ): Promise<T> {
    const startTime = performance.now();
    
    try {
      const result = await fn();
      const duration = performance.now() - startTime;
      
      this.recordMetric(`${operation}.duration`, duration, {
        ...tags,
        status: 'success',
      });
      
      this.log('info', `${operation} completed`, { duration, ...tags });
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.recordMetric(`${operation}.duration`, duration, {
        ...tags,
        status: 'error',
      });
      
      this.log('error', `${operation} failed`, { duration, ...tags }, error as Error);
      
      throw error;
    }
  }

  /**
   * Track API calls
   */
  trackApiCall(endpoint: string, method: string, statusCode: number, duration: number) {
    this.recordMetric('api.request', 1, {
      endpoint,
      method,
      status: String(statusCode),
    });

    this.recordMetric('api.duration', duration, {
      endpoint,
      method,
    });

    if (statusCode >= 400) {
      this.log('warn', `API error: ${method} ${endpoint}`, {
        statusCode,
        duration,
      });
    }
  }

  /**
   * Track user actions
   */
  trackUserAction(action: string, metadata?: Record<string, any>) {
    this.recordMetric('user.action', 1, {
      action,
      ...metadata,
    });

    this.log('info', `User action: ${action}`, metadata);
  }

  /**
   * Track errors
   */
  trackError(error: Error, context?: Record<string, any>) {
    this.recordMetric('error.count', 1, {
      type: error.name,
      message: error.message,
    });

    this.log('error', error.message, context, error);

    // In production, send to error tracking service (Sentry, Rollbar, etc.)
    this.sendToErrorTracking(error, context);
  }

  /**
   * Get recent metrics
   */
  getMetrics(name?: string, limit: number = 100): MetricData[] {
    let filtered = this.metrics;
    
    if (name) {
      filtered = filtered.filter(m => m.name === name);
    }
    
    return filtered.slice(-limit);
  }

  /**
   * Get recent logs
   */
  getLogs(level?: LogEntry['level'], limit: number = 100): LogEntry[] {
    let filtered = this.logs;
    
    if (level) {
      filtered = filtered.filter(l => l.level === level);
    }
    
    return filtered.slice(-limit);
  }

  /**
   * Calculate metric statistics
   */
  getMetricStats(name: string, timeWindow: number = 60000): {
    avg: number;
    min: number;
    max: number;
    count: number;
  } {
    const now = Date.now();
    const metrics = this.metrics.filter(
      m => m.name === name && m.timestamp > now - timeWindow
    );

    if (metrics.length === 0) {
      return { avg: 0, min: 0, max: 0, count: 0 };
    }

    const values = metrics.map(m => m.value);
    
    return {
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length,
    };
  }

  /**
   * Send metric to external monitoring service
   */
  private sendToMonitoringService(metric: MetricData) {
    // Implementation would send to Prometheus, DataDog, CloudWatch, etc.
    // For now, just store locally
    
    try {
      const monitoringEndpoint = import.meta.env?.VITE_MONITORING_ENDPOINT;
      if (monitoringEndpoint) {
        // Example: Send to monitoring endpoint
        fetch(monitoringEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(metric),
        }).catch(err => {
          console.error('Failed to send metric:', err);
        });
      }
    } catch {
      // Environment not available, skip sending
    }
  }

  /**
   * Send log to external logging service
   */
  private sendToLoggingService(entry: LogEntry) {
    // Implementation would send to ELK, Splunk, CloudWatch Logs, etc.
    
    try {
      const loggingEndpoint = import.meta.env?.VITE_LOGGING_ENDPOINT;
      if (loggingEndpoint) {
        fetch(loggingEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...entry,
            error: entry.error ? {
              name: entry.error.name,
              message: entry.error.message,
              stack: entry.error.stack,
            } : undefined,
          }),
        }).catch(err => {
          console.error('Failed to send log:', err);
        });
      }
    } catch {
      // Environment not available, skip sending
    }
  }

  /**
   * Send error to error tracking service
   */
  private sendToErrorTracking(error: Error, context?: Record<string, any>) {
    // Implementation would send to Sentry, Rollbar, etc.
    
    try {
      const errorTrackingEndpoint = import.meta.env?.VITE_ERROR_TRACKING_ENDPOINT;
      if (errorTrackingEndpoint) {
        fetch(errorTrackingEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            error: {
              name: error.name,
              message: error.message,
              stack: error.stack,
            },
            context,
            timestamp: Date.now(),
          }),
        }).catch(err => {
          console.error('Failed to send error:', err);
        });
      }
    } catch {
      // Environment not available, skip sending
    }
  }

  /**
   * Get health check status
   */
  getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, boolean>;
    uptime: number;
  } {
    const recentErrors = this.logs.filter(
      l => l.level === 'error' && l.timestamp > Date.now() - 60000
    ).length;

    return {
      status: recentErrors > 10 ? 'unhealthy' : recentErrors > 5 ? 'degraded' : 'healthy',
      checks: {
        api: true,
        database: true,
        processing: true,
      },
      uptime: performance.now(),
    };
  }
}

// Singleton instance
export const monitoring = new MonitoringService();

// Convenience functions
export const recordMetric = (name: string, value: number, tags?: Record<string, string>) =>
  monitoring.recordMetric(name, value, tags);

export const trackTiming = <T,>(operation: string, fn: () => Promise<T>, tags?: Record<string, string>) =>
  monitoring.trackTiming(operation, fn, tags);

export const trackApiCall = (endpoint: string, method: string, statusCode: number, duration: number) =>
  monitoring.trackApiCall(endpoint, method, statusCode, duration);

export const trackUserAction = (action: string, metadata?: Record<string, any>) =>
  monitoring.trackUserAction(action, metadata);

export const trackError = (error: Error, context?: Record<string, any>) =>
  monitoring.trackError(error, context);

export const log = {
  info: (message: string, context?: Record<string, any>) =>
    monitoring.log('info', message, context),
  warn: (message: string, context?: Record<string, any>) =>
    monitoring.log('warn', message, context),
  error: (message: string, context?: Record<string, any>, error?: Error) =>
    monitoring.log('error', message, context, error),
  debug: (message: string, context?: Record<string, any>) =>
    monitoring.log('debug', message, context),
};
