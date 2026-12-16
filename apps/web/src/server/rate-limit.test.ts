import { describe, expect, it } from "vitest";
import {
  checkAuthRateLimits,
  FallbackRateLimiter,
  FIXED_WINDOW_SCRIPT,
  MemoryRateLimiter,
  type RateLimiter,
  type RedisLike,
  RedisRateLimiter,
} from "./rate-limit";

describe("rate limiting", () => {
  it("limits within a fixed window and resets afterwards", async () => {
    let now = 1_000_000;
    const limiter = new MemoryRateLimiter(() => now);
    expect(await limiter.consume("k", 2, 60)).toMatchObject({ allowed: true, remaining: 1 });
    expect(await limiter.consume("k", 2, 60)).toMatchObject({ allowed: true, remaining: 0 });
    const blocked = await limiter.consume("k", 2, 60);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);
    now += 60_000;
    expect(await limiter.consume("k", 2, 60)).toMatchObject({ allowed: true });
  });

  it("limits by both IP and username", async () => {
    const limiter = new MemoryRateLimiter(() => 0);
    const limits = { ipLimit: 10, usernameLimit: 2, windowSeconds: 60 };
    expect(
      (
        await checkAuthRateLimits(
          limiter,
          { action: "login", ip: "1.1.1.1", username: "Sofi" },
          limits,
        )
      ).allowed,
    ).toBe(true);
    expect(
      (
        await checkAuthRateLimits(
          limiter,
          { action: "login", ip: "2.2.2.2", username: "sofi" },
          limits,
        )
      ).allowed,
    ).toBe(true);
    const blocked = await checkAuthRateLimits(
      limiter,
      { action: "login", ip: "3.3.3.3", username: "SOFI" },
      limits,
    );
    expect(blocked).toMatchObject({ allowed: false, retryAfterSeconds: 60 });
  });

  it("evaluates the atomic Redis script and repairs a missing TTL", async () => {
    const store = new Map<string, { count: number; ttl: number }>();
    const evalCalls: { script: string; key: string; window: number }[] = [];
    // Simulates the Lua script's semantics: INCR, set expiry on first hit,
    // and re-arm the TTL if it is missing (ttl < 0).
    const fakeRedis: RedisLike = {
      async eval(script, _numKeys, ...args) {
        const [key, window] = args;
        if (typeof key !== "string" || typeof window !== "number") {
          throw new Error("bad args");
        }
        evalCalls.push({ script, key, window });
        const entry = store.get(key) ?? { count: 0, ttl: -1 };
        entry.count += 1;
        if (entry.count === 1 || entry.ttl < 0) {
          entry.ttl = window;
        }
        store.set(key, entry);
        return [entry.count, entry.ttl];
      },
    };
    const redisLimiter = new RedisRateLimiter(fakeRedis);
    expect((await redisLimiter.consume("k", 1, 30)).allowed).toBe(true);
    const blocked = await redisLimiter.consume("k", 1, 30);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(30);
    expect(evalCalls[0]?.script).toBe(FIXED_WINDOW_SCRIPT);
    expect(evalCalls[0]?.key).toBe("sl:rl:k");

    // A bucket left behind without a TTL (e.g. legacy EXPIRE failure) is repaired.
    store.set("sl:rl:stuck", { count: 99, ttl: -1 });
    const repaired = await redisLimiter.consume("stuck", 100, 45);
    expect(repaired.allowed).toBe(true);
    expect(store.get("sl:rl:stuck")?.ttl).toBe(45);

    // Malformed Redis responses fail over to the fallback limiter.
    const malformed: RateLimiter = new RedisRateLimiter({
      async eval() {
        return "not-a-pair";
      },
    });
    const failing: RateLimiter = {
      async consume() {
        throw new Error("redis down");
      },
    };
    const fallback = new FallbackRateLimiter(failing, new MemoryRateLimiter(() => 0));
    expect((await fallback.consume("x", 1, 30)).allowed).toBe(true);
    const fallbackMalformed = new FallbackRateLimiter(malformed, new MemoryRateLimiter(() => 0));
    expect((await fallbackMalformed.consume("y", 1, 30)).allowed).toBe(true);
  });
});
