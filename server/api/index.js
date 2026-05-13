// Vercel serverless function entry point
const dotenv = require('dotenv');
const connectDB = require('../src/config/db');
const app = require('../src/app');
const logger = require('../src/config/logger');

// Load env vars
dotenv.config();

// Connect to database (async, but don't block)
connectDB().catch(err => {
  logger.error('Database connection error:', err);
});

// Note: Socket.IO and scheduled jobs are not supported in Vercel serverless
// For production with WebSockets, consider:
// 1. Using a separate service (e.g., Railway, Render) for WebSocket support
// 2. Or using Vercel's Edge Functions with alternative real-time solutions

// Export for Vercel serverless
module.exports = app;

