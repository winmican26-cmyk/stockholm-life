export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

/** Fixed-window limiter for local development and deterministic tests. */
export class MemoryRateLimiter implements RateLimiter {
  private readonly entries = new Map<string, WindowEntry>();
  private readonly nowMs: () => number;

  // biome-ignore lint/complexity/useDateNow: apps/* ban ambient clock calls (scripts/check-rules.mjs)
  constructor(nowMs: () => number = () => new Date().getTime()) {
    this.nowMs = nowMs;
  }

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const now = this.nowMs();
    let entry = this.entries.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowSeconds * 1000 };
      this.entries.set(key, entry);
    }
    entry.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    const allowed = entry.count <= limit;
    const result = {
      allowed,
      limit,
      remaining: Math.max(0, limit - entry.count),
      retryAfterSeconds: allowed ? 0 : retryAfterSeconds,
    };
    if (this.entries.size > 10_000) {
      for (const [entryKey, value] of this.entries) {
        if (value.resetAt <= now) {
          this.entries.delete(entryKey);
        }
      }
    }
    return result;
  }
}

export interface RedisLike {
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>;
}

/**
 * Atomic fixed-window increment: creates the window with a TTL on the first
 * hit, and repairs a missing TTL defensively so a bucket can never be left
 * permanently rate-limited if a previous EXPIRE was lost.
 */
export const FIXED_WINDOW_SCRIPT = `local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("TTL", KEYS[1])
if ttl < 0 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {count, ttl}`;

/** Redis fixed-window limiter implemented as a single atomic Lua EVAL. */
export class RedisRateLimiter implements RateLimiter {
  private readonly redis: RedisLike;
  private readonly prefix: string;

  constructor(redis: RedisLike, prefix = "sl:rl:") {
    this.redis = redis;
    this.prefix = prefix;
  }

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const redisKey = `${this.prefix}${key}`;
    const raw = await this.redis.eval(FIXED_WINDOW_SCRIPT, 1, redisKey, windowSeconds);
    if (!Array.isArray(raw) || raw.length < 2) {
      throw new Error("Unexpected Redis rate-limit response");
    }
    const count = Number(raw[0]);
    const ttl = Number(raw[1]);
    if (!Number.isFinite(count) || !Number.isFinite(ttl)) {
      throw new Error("Invalid Redis rate-limit response");
    }
    const allowed = count <= limit;
    return {
      allowed,
      limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: allowed ? 0 : Math.max(1, ttl),
    };
  }
}

/**
 * Uses Redis when configured and falls back to an in-process limiter if Redis
 * is unreachable, so an outage degrades limits instead of taking auth down.
 */
export class FallbackRateLimiter implements RateLimiter {
  private readonly primary: RateLimiter;
  private readonly fallback: RateLimiter;

  constructor(primary: RateLimiter, fallback: RateLimiter) {
    this.primary = primary;
    this.fallback = fallback;
  }

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    try {
      return await this.primary.consume(key, limit, windowSeconds);
    } catch (error) {
      console.error("[rate-limit] primary limiter failed; using fallback", error);
      return this.fallback.consume(key, limit, windowSeconds);
    }
  }
}

export interface AuthRateLimits {
  ipLimit: number;
  usernameLimit: number;
  windowSeconds: number;
}

export const DEFAULT_AUTH_RATE_LIMITS: AuthRateLimits = {
  ipLimit: 10,
  usernameLimit: 5,
  windowSeconds: 60,
};

export async function checkAuthRateLimits(
  limiter: RateLimiter,
  input: { action: "register" | "login"; ip: string; username: string },
  limits: AuthRateLimits = DEFAULT_AUTH_RATE_LIMITS,
): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }> {
  const ipResult = await limiter.consume(
    `auth:${input.action}:ip:${input.ip}`,
    limits.ipLimit,
    limits.windowSeconds,
  );
  const userResult = await limiter.consume(
    `auth:${input.action}:user:${input.username.toLowerCase()}`,
    limits.usernameLimit,
    limits.windowSeconds,
  );
  if (!ipResult.allowed || !userResult.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(ipResult.retryAfterSeconds, userResult.retryAfterSeconds),
    };
  }
  return { allowed: true };
}
