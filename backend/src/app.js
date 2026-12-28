const express = require('express');
const { sendSuccess, sendError } = require('./utils/response');

const app = express();

// Parse incoming JSON request bodies
app.use(express.json());

// Basic health check route
app.get('/api/health', (req, res) => {
  return sendSuccess(res, 200, 'Spendly API is running', { status: 'ok' });
});

// Handle unknown routes
app.use((req, res) => {
  return sendError(res, 404, 'Route not found');
});

// Global error handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;
  console.error(err);
  return sendError(res, statusCode, message);
});

module.exports = app;
