interface RateLimitEntry {
  failureTimestamps: number[];
}

const DEFAULT_MAX_FAILURES = 8;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 5000;

export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly maxFailures: number;
  private readonly windowMs: number;

  constructor(
    maxFailures = DEFAULT_MAX_FAILURES,
    windowMs = DEFAULT_WINDOW_MS,
  ) {
    this.maxFailures = maxFailures;
    this.windowMs = windowMs;
  }

  private pruneKey(key: string, nowMs: number): number[] {
    const entry = this.store.get(key);
    if (!entry) {
      return [];
    }

    const cutoff = nowMs - this.windowMs;
    const recent = entry.failureTimestamps.filter(
      (timestamp) => timestamp > cutoff,
    );

    if (recent.length === 0) {
      this.store.delete(key);
    } else {
      entry.failureTimestamps = recent;
    }

    return recent;
  }

  checkBlocked(
    key: string,
    nowMs = Date.now(),
  ): { isBlocked: boolean; retryAfterSeconds: number } {
    const recent = this.pruneKey(key, nowMs);

    if (recent.length < this.maxFailures) {
      return { isBlocked: false, retryAfterSeconds: 0 };
    }

    const oldestTimestamp = recent[0];
    const retryAfterMs = Math.max(0, oldestTimestamp + this.windowMs - nowMs);

    return {
      isBlocked: true,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recordFailure(key: string, nowMs = Date.now()): void {
    // Cap tracked keys so an attacker flooding random usernames cannot exhaust memory.
    if (this.store.size >= MAX_TRACKED_KEYS && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }

    const recent = this.pruneKey(key, nowMs);
    recent.push(nowMs);
    this.store.set(key, { failureTimestamps: recent });
  }

  reset(key: string): void {
    this.store.delete(key);
  }
}

export const loginRateLimiter = new SlidingWindowRateLimiter();

// Visitors can fake their address, so each account also has a limit of its own.
export const accountLoginRateLimiter = new SlidingWindowRateLimiter(30);

export const passwordChangeRateLimiter = new SlidingWindowRateLimiter();

export const uploadRateLimiter = new SlidingWindowRateLimiter(100);

// Separate per student cooldown for anonymous reports without linking any report ID.
export const reportSubmissionRateLimiter = new SlidingWindowRateLimiter(
  2,
  24 * 60 * 60 * 1000,
);

export const reportLookupRateLimiter = new SlidingWindowRateLimiter(
  20,
  15 * 60 * 1000,
);

export const commentRateLimiter = new SlidingWindowRateLimiter(6, 60 * 1000);
