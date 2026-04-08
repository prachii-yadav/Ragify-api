require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const docsRoutes = require('./routes/docs.routes');
const askRoutes = require('./routes/ask.routes');
const errorHandler = require('./middleware/errorHandler.middleware');
const { initRateLimiter } = require('./middleware/rateLimiter.middleware');
const logger = require('./config/logger');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/docs', docsRoutes);
app.use('/api/ask', askRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

async function startServer() {
  await connectDB();
  await initRateLimiter();
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    logger.info(`Server running on port ${port} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

module.exports = { app, startServer };
