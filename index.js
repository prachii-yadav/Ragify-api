const { startServer } = require('./src/app');

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
