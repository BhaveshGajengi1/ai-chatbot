import type { ErrorCode } from "./errors";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  userId?: string;
  chatId?: string;
  requestId?: string;
  duration?: number;
  [key: string]: unknown;
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: LogContext;
  error?: {
    code?: ErrorCode;
    message: string;
    stack?: string;
  };
}

class Logger {
  private requestId: string | null = null;

  setRequestId(id: string) {
    this.requestId = id;
  }

  private log(level: LogLevel, message: string, context?: LogContext) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context: {
        ...context,
        requestId: this.requestId || context?.requestId,
      },
    };

    // In production, send to observability service
    // For now, structured console logging
    if (level === "error") {
      console.error(JSON.stringify(entry, null, 2));
    } else if (level === "warn") {
      console.warn(JSON.stringify(entry, null, 2));
    } else {
      console.log(JSON.stringify(entry, null, 2));
    }
  }

  debug(message: string, context?: LogContext) {
    this.log("debug", message, context);
  }

  info(message: string, context?: LogContext) {
    this.log("info", message, context);
  }

  warn(message: string, context?: LogContext) {
    this.log("warn", message, context);
  }

  error(
    message: string,
    error?: Error & { code?: ErrorCode },
    context?: LogContext
  ) {
    this.log("error", message, {
      ...context,
      error: error
        ? {
            code: error.code,
            message: error.message,
            stack: error.stack,
          }
        : undefined,
    });
  }

  // Request/response logging
  logRequest(method: string, path: string, context?: LogContext) {
    this.info(`${method} ${path}`, { ...context, type: "request" });
  }

  logResponse(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    context?: LogContext
  ) {
    this.info(`${method} ${path} ${statusCode}`, {
      ...context,
      type: "response",
      statusCode,
      duration,
    });
  }
}

export const logger = new Logger();
