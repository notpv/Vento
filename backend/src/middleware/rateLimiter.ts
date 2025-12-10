import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: {
    error: 'Too many requests',
    message: 'You have exceeded the rate limit. Please try again in 15 minutes.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many requests',
      message: 'You have exceeded the rate limit. Please try again later.',
      retryAfter: Math.ceil(15 * 60)
    });
  }
});

// Strict rate limiter for auth routes (login, register)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    error: 'Too many login attempts',
    message: 'Too many login attempts. Please try again in 15 minutes.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful logins
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many login attempts',
      message: 'Your account is temporarily locked due to too many failed attempts. Please try again in 15 minutes.',
      retryAfter: 15 * 60
    });
  }
});

// Rate limiter for password reset
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 requests per hour
  message: {
    error: 'Too many password reset requests',
    message: 'Too many password reset attempts. Please try again in an hour.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter for payment creation
export const paymentLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // 10 payment attempts per 5 minutes
  message: {
    error: 'Too many payment attempts',
    message: 'Too many payment attempts. Please wait before trying again.',
    retryAfter: 5 * 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter for AI features (expensive operations)
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 AI requests per minute
  message: {
    error: 'AI rate limit exceeded',
    message: 'Too many AI requests. Please wait a moment before trying again.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter for event creation
export const eventCreationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 events per hour
  message: {
    error: 'Event creation limit exceeded',
    message: 'You have created too many events. Please try again later.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter for booking (prevent bulk buying)
export const bookingLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 bookings per minute
  message: {
    error: 'Booking rate limit exceeded',
    message: 'Too many booking attempts. Please slow down.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// IP-based brute force protection
const bruteForceAttempts = new Map<string, { count: number; lastAttempt: Date }>();

export const bruteForceProtection = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = new Date();
  
  const attempt = bruteForceAttempts.get(ip);
  
  if (attempt) {
    // Reset after 30 minutes
    const timeDiff = now.getTime() - attempt.lastAttempt.getTime();
    if (timeDiff > 30 * 60 * 1000) {
      bruteForceAttempts.delete(ip);
    } else if (attempt.count >= 10) {
      return res.status(429).json({
        error: 'Access temporarily blocked',
        message: 'Too many suspicious requests from your IP. Please try again later.',
        retryAfter: Math.ceil((30 * 60 * 1000 - timeDiff) / 1000)
      });
    }
  }
  
  next();
};

// Track failed attempt
export const trackFailedAttempt = (ip: string) => {
  const attempt = bruteForceAttempts.get(ip);
  if (attempt) {
    attempt.count += 1;
    attempt.lastAttempt = new Date();
  } else {
    bruteForceAttempts.set(ip, { count: 1, lastAttempt: new Date() });
  }
};

// Clear attempt on success
export const clearAttempts = (ip: string) => {
  bruteForceAttempts.delete(ip);
};
