/**
 * Setup Proxy for Development
 * ============================
 * Configures proxy for API requests during development
 * 
 * Problem it solves:
 * - Frontend runs on port 3000 (localhost:3000)
 * - Backend runs on port 5000 (localhost:5000)
 * - Browser prevents cross-origin requests (CORS issues)
 * 
 * Solution:
 * - Proxy routes /api requests from frontend to backend
 * - All /api/... requests get forwarded to http://localhost:5000
 * - Eliminates CORS issues during development
 * 
 * Note:
 * - Only used in development (npm start)
 * - Production uses direct backend URL via REACT_APP_API_URL env var
 * 
 * This file is automatically loaded by Create React App
 */

const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Intercept all requests to /api and forward to backend
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:5000', // Backend server address
      changeOrigin: true, // Required for proxying to different domain/port
    })
  );
};
