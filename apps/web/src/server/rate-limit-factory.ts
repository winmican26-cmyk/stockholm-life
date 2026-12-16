import {
  FallbackRateLimiter,
  MemoryRateLimiter,
  type RateLimiter,
  type RedisLike,
  RedisRateLimiter,
} from "./rate-limit";

declare global {
  // eslint-disable-next-line no-var
  var __stockholmLifeRateLimiter: RateLimiter | undefined;
}

const memoryFallback = new MemoryRateLimiter();

/** Returns the deployment-wide rate limiter (Redis when configured, memory fallback). */
export async function getRateLimiter(): Promise<RateLimiter> {
  if (globalThis.__stockholmLifeRateLimiter) {
    return globalThis.__stockholmLifeRateLimiter;
  }
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.warn(
      "[rate-limit] REDIS_URL not set; using in-process rate limiter (single instance only)",
    );
    globalThis.__stockholmLifeRateLimiter = memoryFallback;
    return memoryFallback;
  }
  try {
    const { default: Redis } = await import("ioredis");
    const redis = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2000,
      lazyConnect: true,
      retryStrategy: () => 5000,
    });
    redis.on("error", (error) => {
      console.error("[rate-limit] Redis error", error.message);
    });
    const redisLimiter = new RedisRateLimiter(redis as unknown as RedisLike);
    const limiter = new FallbackRateLimiter(redisLimiter, memoryFallback);
    globalThis.__stockholmLifeRateLimiter = limiter;
    return limiter;
  } catch (error) {
    console.error("[rate-limit] could not initialise Redis; using in-process limiter", error);
    globalThis.__stockholmLifeRateLimiter = memoryFallback;
    return memoryFallback;
  }
}
