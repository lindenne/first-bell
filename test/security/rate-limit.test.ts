import { describe, expect, it } from "vitest";
import { SlidingWindowRateLimiter } from "@/lib/rate-limit";

describe("login brute force rate limiter", () => {
  it("blocks after reaching the failure threshold and unlocks after window expires", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    const key = "127.0.0.1:admin";
    const startTime = 1_000_000;

    limiter.recordFailure(key, startTime);
    limiter.recordFailure(key, startTime + 1000);
    expect(limiter.checkBlocked(key, startTime + 2000).isBlocked).toBe(false);

    limiter.recordFailure(key, startTime + 3000);
    const blockedState = limiter.checkBlocked(key, startTime + 4000);
    expect(blockedState.isBlocked).toBe(true);
    expect(blockedState.retryAfterSeconds).toBeGreaterThan(0);

    const afterExpiryState = limiter.checkBlocked(key, startTime + 61_000);
    expect(afterExpiryState.isBlocked).toBe(false);
  });

  it("clears failure history on successful login reset", () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    const key = "127.0.0.1:260714";

    limiter.recordFailure(key, 10_000);
    limiter.recordFailure(key, 11_000);
    expect(limiter.checkBlocked(key, 12_000).isBlocked).toBe(true);

    limiter.reset(key);
    expect(limiter.checkBlocked(key, 12_500).isBlocked).toBe(false);
  });
});
