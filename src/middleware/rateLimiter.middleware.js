const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const { createClient } = require('redis');

let limiterMiddleware = null;

async function initRateLimiter() {
  const client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
  client.on('error', (err) => console.error('Redis error:', err.message));
  await client.connect();

  limiterMiddleware = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    // Auth middleware always runs first so req.user is guaranteed here
    keyGenerator: (req) => `ask:${req.user._id.toString()}`,
    // Suppress IPv6 warning — we key by user ID, not IP
    validate: { keyGeneratorIpFallback: false },
    store: new RedisStore({
      sendCommand: (...args) => client.sendCommand(args),
    }),
    handler: (_req, res) => {
      res.status(429).json({
        error: 'Too many requests. Limit is 10 requests per minute per user.',
      });
    },
  });

  return limiterMiddleware;
}

function getAskRateLimiter() {
  return (req, res, next) => {
    if (!limiterMiddleware) {
      return next(new Error('Rate limiter not initialized'));
    }
    return limiterMiddleware(req, res, next);
  };
}

module.exports = { initRateLimiter, getAskRateLimiter };
