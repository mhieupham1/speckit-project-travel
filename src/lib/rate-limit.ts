import { NextRequest, NextResponse } from 'next/server';
import { logger } from './logger';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

class RateLimiter {
  private store: RateLimitStore = {};
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000);
  }

  private cleanup() {
    const now = Date.now();
    for (const key in this.store) {
      if (this.store[key].resetTime <= now) {
        delete this.store[key];
      }
    }
  }

  private getKey(request: NextRequest, identifier?: string): string {
    if (identifier) {
      return `custom:${identifier}`;
    }

    // Try to get IP from various headers (for different deployment environments)
    const forwarded = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const cfConnectingIp = request.headers.get('cf-connecting-ip');

    const ip = forwarded?.split(',')[0] || realIp || cfConnectingIp || 'unknown';
    return `ip:${ip}`;
  }

  public async checkLimit(
    request: NextRequest,
    options: {
      windowMs: number; // Time window in milliseconds
      maxRequests: number; // Maximum requests per window
      identifier?: string; // Custom identifier (e.g., user email)
      skipSuccessfulRequests?: boolean;
    }
  ): Promise<{
    allowed: boolean;
    limit: number;
    remaining: number;
    resetTime: number;
  }> {
    const key = this.getKey(request, options.identifier);
    const now = Date.now();
    const windowStart = now - options.windowMs;

    // Get or create entry
    let entry = this.store[key];
    if (!entry || entry.resetTime <= now) {
      entry = {
        count: 0,
        resetTime: now + options.windowMs,
      };
      this.store[key] = entry;
    }

    // Check if request is allowed
    const allowed = entry.count < options.maxRequests;

    if (allowed) {
      entry.count++;
    }

    const remaining = Math.max(0, options.maxRequests - entry.count);

    // Log rate limiting events
    if (!allowed) {
      logger.warn('Rate limit exceeded', {
        key,
        count: entry.count,
        limit: options.maxRequests,
        windowMs: options.windowMs,
        userAgent: request.headers.get('user-agent'),
        url: request.url,
      });
    }

    return {
      allowed,
      limit: options.maxRequests,
      remaining,
      resetTime: entry.resetTime,
    };
  }

  public destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}

// Global rate limiter instance
const rateLimiter = new RateLimiter();

// Predefined rate limiting configurations
export const rateLimitConfigs = {
  // Booking requests: 3 requests per 5 minutes per IP
  booking: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 3,
  },
  // General API: 100 requests per minute per IP
  api: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
  },
  // Admin API: 1000 requests per minute per user
  admin: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 1000,
  },
  // Auth attempts: 5 requests per 15 minutes per IP
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
  },
};

/**
 * Rate limiting middleware for API routes
 */
export async function rateLimit(
  request: NextRequest,
  config: typeof rateLimitConfigs.booking,
  identifier?: string
): Promise<{
  success: boolean;
  response?: NextResponse;
  headers: Record<string, string>;
}> {
  try {
    const result = await rateLimiter.checkLimit(request, {
      ...config,
      identifier,
    });

    const headers = {
      'X-RateLimit-Limit': result.limit.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
    };

    if (!result.allowed) {
      const retryAfter = Math.ceil((result.resetTime - Date.now()) / 1000);

      return {
        success: false,
        response: NextResponse.json(
          {
            error: 'Rate limit exceeded',
            message: 'Too many requests. Please try again later.',
            retryAfter: retryAfter,
          },
          {
            status: 429,
            headers: {
              ...headers,
              'Retry-After': retryAfter.toString(),
            },
          }
        ),
        headers,
      };
    }

    return {
      success: true,
      headers,
    };
  } catch (error) {
    logger.error('Rate limiting error', error);

    // On error, allow the request but log the issue
    return {
      success: true,
      headers: {},
    };
  }
}

/**
 * Rate limiting wrapper for booking endpoints
 */
export async function rateLimitBooking(
  request: NextRequest,
  userEmail?: string
): Promise<{
  success: boolean;
  response?: NextResponse;
  headers: Record<string, string>;
}> {
  return rateLimit(request, rateLimitConfigs.booking, userEmail);
}

/**
 * Rate limiting wrapper for general API endpoints
 */
export async function rateLimitAPI(
  request: NextRequest
): Promise<{
  success: boolean;
  response?: NextResponse;
  headers: Record<string, string>;
}> {
  return rateLimit(request, rateLimitConfigs.api);
}

/**
 * Rate limiting wrapper for admin API endpoints
 */
export async function rateLimitAdmin(
  request: NextRequest,
  userId?: string
): Promise<{
  success: boolean;
  response?: NextResponse;
  headers: Record<string, string>;
}> {
  return rateLimit(request, rateLimitConfigs.admin, userId);
}

/**
 * Rate limiting wrapper for authentication endpoints
 */
export async function rateLimitAuth(
  request: NextRequest,
  identifier?: string
): Promise<{
  success: boolean;
  response?: NextResponse;
  headers: Record<string, string>;
}> {
  return rateLimit(request, rateLimitConfigs.auth, identifier);
}

export default rateLimiter;