const { z } = require('zod');
const logger = require('../config/logger');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  // Zod validation errors → 400
  if (err instanceof z.ZodError) {
    return res.status(400).json({ error: 'Validation error', details: err.errors });
  }

  const status = err.status || err.statusCode || 500;

  logger.error({
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  res.status(status).json({
    error: status < 500 ? err.message : 'Internal server error',
  });
}

module.exports = errorHandler;
