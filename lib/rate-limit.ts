import { ChatSDKError } from "./errors";
import { logger } from "./logger";

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

// In-memory rate limiting (fallback if Redis unavailable)
class InMemoryRateLimiter {
  private requests: Map<string, { count: number; resetAt: number }> = new Map();

  async checkLimit(
    key: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const record = this.requests.get(key);

    // Clean up expired entries periodically
    if (Math.random() < 0.01) {
      this.cleanup();
    }

    if (!record || now > record.resetAt) {
      // New window
      const resetAt = now + config.windowMs;
      this.requests.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetAt: new Date(resetAt),
      };
    }

    if (record.count >= config.maxRequests) {
      // Rate limit exceeded
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(record.resetAt),
      };
    }

    // Increment count
    record.count++;
    this.requests.set(key, record);

    return {
      allowed: true,
      remaining: config.maxRequests - record.count,
      resetAt: new Date(record.resetAt),
    };
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, record] of this.requests.entries()) {
      if (now > record.resetAt) {
        this.requests.delete(key);
      }
    }
  }
}

// Redis-based rate limiting (preferred for production)
class RedisRateLimiter {
  private redis: any; // Type from redis package

  constructor() {
    // Try to initialize Redis, fall back to in-memory if unavailable
    try {
      if (process.env.REDIS_URL) {
        // Lazy load redis to avoid errors if not installed
        const { createClient } = require("redis");
        this.redis = createClient({ url: process.env.REDIS_URL });
        this.redis.connect().catch((err: Error) => {
          logger.warn("Redis connection failed, using in-memory rate limiting", {
            error: err.message,
          });
          this.redis = null;
        });
      }
    } catch (error) {
      logger.warn("Redis not available, using in-memory rate limiting");
      this.redis = null;
    }
  }

  async checkLimit(
    key: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    if (!this.redis) {
      throw new Error("Redis not initialized");
    }

    const now = Date.now();
    const windowKey = `ratelimit:${key}`;

    try {
      // Use Redis pipeline for atomic operations
      const count = await this.redis.incr(windowKey);

      if (count === 1) {
        // First request in window, set expiry
        await this.redis.pExpire(windowKey, config.windowMs);
      }

      const ttl = await this.redis.pTTL(windowKey);
      const resetAt = new Date(now + ttl);

      if (count > config.maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          resetAt,
        };
      }

      return {
        allowed: true,
        remaining: config.maxRequests - count,
        resetAt,
      };
    } catch (error) {
      logger.error("Redis rate limit check failed", error as Error);
      throw error;
    }
  }
}

// Main rate limiter with automatic fallback
class RateLimiter {
  private redisLimiter: RedisRateLimiter;
  private memoryLimiter: InMemoryRateLimiter;
  private useRedis: boolean = false;

  constructor() {
    this.redisLimiter = new RedisRateLimiter();
    this.memoryLimiter = new InMemoryRateLimiter();

    // Check if Redis is available
    this.useRedis = !!process.env.REDIS_URL;
  }

  async checkLimit(
    userId: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const key = `user:${userId}`;

    try {
      if (this.useRedis) {
        return await this.redisLimiter.checkLimit(key, config);
      }
    } catch (error) {
      logger.warn("Redis rate limiting failed, falling back to in-memory", {
        error: (error as Error).message,
      });
      this.useRedis = false;
    }

    return await this.memoryLimiter.checkLimit(key, config);
  }

  async enforceLimit(
    userId: string,
    config: RateLimitConfig
  ): Promise<void> {
    const result = await this.checkLimit(userId, config);

    if (!result.allowed) {
      const resetIn = Math.ceil(
        (result.resetAt.getTime() - Date.now()) / 1000
      );
      throw new ChatSDKError(
        "rate_limit:chat",
        `Rate limit exceeded. Try again in ${resetIn} seconds.`
      );
    }
  }
}

// Default rate limit configurations
export const RATE_LIMITS = {
  chat: {
    maxRequests: 50, // 50 messages per hour
    windowMs: 60 * 60 * 1000, // 1 hour
  },
  api: {
    maxRequests: 100, // 100 API calls per minute
    windowMs: 60 * 1000, // 1 minute
  },
};

export const rateLimiter = new RateLimiter();
