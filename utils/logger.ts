/**
 * Production-ready Logger
 * Replaces console.log with proper logging that can be configured per environment
 *
 * Usage:
 *   logger.info('User logged in', { userId: 123 });
 *   logger.error('API call failed', error);
 *   logger.warn('Deprecated function used');
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  data?: any;
  timestamp: string;
}

class Logger {
  private isDevelopment: boolean = __DEV__;
  private enabledLevels: Set<LogLevel>;

  constructor() {
    // In production, only log warnings and errors
    this.enabledLevels = this.isDevelopment
      ? new Set(['debug', 'info', 'warn', 'error'])
      : new Set(['warn', 'error']);
  }

  private shouldLog(level: LogLevel): boolean {
    return this.enabledLevels.has(level);
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    const dataStr = data ? `\n${JSON.stringify(data, null, 2)}` : '';
    return `${prefix} ${message}${dataStr}`;
  }

  private sendToAnalytics(entry: LogEntry) {
    // In production, send to analytics service
    // Example: Sentry, Firebase Analytics, etc.
    // if (!this.isDevelopment) {
    //   // Sentry.addBreadcrumb({
    //   //   message: entry.message,
    //   //   level: entry.level,
    //   //   data: entry.data,
    //   // });
    // }
  }

  debug(message: string, data?: any) {
    if (!this.shouldLog('debug')) return;

    const entry: LogEntry = {
      level: 'debug',
      message,
      data,
      timestamp: new Date().toISOString(),
    };

    console.log(this.formatMessage('debug', message, data));
    this.sendToAnalytics(entry);
  }

  info(message: string, data?: any) {
    if (!this.shouldLog('info')) return;

    const entry: LogEntry = {
      level: 'info',
      message,
      data,
      timestamp: new Date().toISOString(),
    };

    console.info(this.formatMessage('info', message, data));
    this.sendToAnalytics(entry);
  }

  warn(message: string, data?: any) {
    if (!this.shouldLog('warn')) return;

    const entry: LogEntry = {
      level: 'warn',
      message,
      data,
      timestamp: new Date().toISOString(),
    };

    console.warn(this.formatMessage('warn', message, data));
    this.sendToAnalytics(entry);
  }

  error(message: string, error?: any) {
    if (!this.shouldLog('error')) return;

    const entry: LogEntry = {
      level: 'error',
      message,
      data: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
      } : error,
      timestamp: new Date().toISOString(),
    };

    console.error(this.formatMessage('error', message, error));
    this.sendToAnalytics(entry);

    // In production, send to crash reporting service
    // if (!this.isDevelopment && error instanceof Error) {
    //   Sentry.captureException(error);
    // }
  }

  // Convenience method for API errors
  apiError(endpoint: string, error: any, requestData?: any) {
    this.error(`API Error: ${endpoint}`, {
      endpoint,
      error,
      requestData,
    });
  }
}

// Export singleton instance
export const logger = new Logger();

// Helper to replace console.log in existing code
export const devLog = (__DEV__ ? console.log : () => {}) as typeof console.log;
