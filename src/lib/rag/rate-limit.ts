type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 10 * 60 * 1000;

const LIMITS: Record<string, number> = {
  ask: 80,
  upload: 24,
  live: 30,
};

export function checkRateLimit(
  kind: keyof typeof LIMITS,
): { ok: boolean; retryAfterSec: number } {
  pruneBuckets();
  const key = kind;
  const max = LIMITS[kind];
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, retryAfterSec: 0 };
  }
  if (current.count >= max) {
    return { ok: false, retryAfterSec: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

function pruneBuckets() {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
