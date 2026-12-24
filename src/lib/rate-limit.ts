import { NextRequest, NextResponse } from 'next/server';

interface Bucket {
  timestamps: number[];
}

// In-memory sliding window store; swap to Redis INCR/ZREMRANGEBYSCORE when REDIS_URL is configured.
const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  keyPrefix: string;
  limit: number;
  windowMs: number;
}

export function checkRateLimit(req: NextRequest, options: RateLimitOptions) {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : req.ip || 'local';
  const key = `${options.keyPrefix}:${ip}`;
  const now = Date.now();
  const windowStart = now - options.windowMs;

  const existing = buckets.get(key) ?? { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => ts > windowStart);

  if (existing.timestamps.length >= options.limit) {
    const oldest = existing.timestamps[0] ?? now;
    const retryAfter = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfter,
      response: NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfter),
            'X-RateLimit-Limit': String(options.limit),
            'X-RateLimit-Remaining': '0',
          },
        }
      ),
    };
  }

  existing.timestamps.push(now);
  buckets.set(key, existing);

  // Light periodic cleanup to prevent unbounded growth
  if (buckets.size > 5000) {
    for (const [k, b] of Array.from(buckets.entries())) {
      if (b.timestamps.every((t) => t <= windowStart)) buckets.delete(k);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.timestamps.length),
    retryAfter: 0,
    response: null,
  };
}
