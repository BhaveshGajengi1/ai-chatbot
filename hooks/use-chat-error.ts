import { useState, useCallback } from "react";
import type { ChatSDKError } from "@/lib/errors";

export interface ChatError {
  code: string;
  message: string;
  canRetry: boolean;
}

export function useChatError() {
  const [error, setError] = useState<ChatError | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleError = useCallback((err: Error | ChatSDKError) => {
    const chatError: ChatError = {
      code: (err as ChatSDKError).type || "unknown_error",
      message: err.message || "An unexpected error occurred",
      canRetry: shouldAllowRetry((err as ChatSDKError).type),
    };

    setError(chatError);
  }, []);

  const retry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setRetryCount(0);
  }, []);

  return {
    error,
    retryCount,
    handleError,
    retry,
    clearError,
  };
}

function shouldAllowRetry(errorType?: string): boolean {
  if (!errorType) return true;

  // Don't allow retry for these error types
  const nonRetryableErrors = [
    "unauthorized",
    "forbidden",
    "rate_limit",
    "not_found",
  ];

  return !nonRetryableErrors.some((type) => errorType.includes(type));
}
