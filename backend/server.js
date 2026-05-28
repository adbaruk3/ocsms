/**
 * OCSMS Backend Server
 * =====================
 * Online Cost Sharing Management System - Main Entry Point
 * 
 * This file sets up the Express.js server with:
 * - CORS configuration for frontend communication
 * - JSON/URL-encoded request parsing
 * - Static file serving (for uploaded documents)
 * - Route definitions for all API endpoints
 * - Global error handling middleware
 */

require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const cors = require('cors'); // Enable Cross-Origin Resource Sharing
const path = require('path');

// Import route handlers for different features
const authRoutes = require('./routes/auth.routes'); // Login, logout, password change
const studentRoutes = require('./routes/student.routes'); // Student profile management
const agreementRoutes = require('./routes/agreement.routes'); // Cost sharing agreements
const costRoutes = require('./routes/cost.routes'); // Cost assignment and structures
const paymentRoutes = require('./routes/payment.routes'); // Payment recording
const alumniRoutes = require('./routes/alumni.routes'); // Alumni operations (grade reports)
const adminRoutes = require('./routes/admin.routes'); // Admin user and system management
const registrarRoutes = require('./routes/registrar.routes'); // Student enrollment management
const reportRoutes = require('./routes/report.routes'); // Financial and activity reports
const departmentRoutes = require('./routes/department.routes'); // Department management

const app = express();

app.disable('x-powered-by'); // Hide Express server header for security
// Configure CORS: Allow requests from frontend (localhost and production URL)
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.CLIENT_URL || 'http://localhost:3000',
  ],
  credentials: true // Allow cookies and authentication headers
}));

// Middleware: Parse incoming request bodies (JSON and URL-encoded)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));
// Serve uploaded files (CSVs, Excel files) statically from /uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Register API routes
app.use('/api/auth', authRoutes); // Authentication endpoints
app.use('/api/students', studentRoutes); // Student management
app.use('/api/agreements', agreementRoutes); // Agreement operations
app.use('/api/costs', costRoutes); // Cost assignment
app.use('/api/payments', paymentRoutes); // Payment recording
app.use('/api/alumni', alumniRoutes); // Alumni operations
app.use('/api/admin', adminRoutes); // Admin functions
app.use('/api/registrar', registrarRoutes); // Registrar functions
app.use('/api/reports', reportRoutes); // Reports generation
app.use('/api/departments', departmentRoutes); // Department operations

// Health check endpoint - confirms API is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'OCSMS API is running', timestamp: new Date() });
});

// 404 Handler: Resource not found
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Resource not found. Please check the requested URL.'
  });
});

/**
 * Global Error Handler Middleware
 * Catches and responds to errors from all routes
 * Handles specific error types and provides meaningful error messages
 */
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack || err);

  // Handle file upload size limit errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Uploaded file is too large. Maximum allowed size is 10 MB.'
    });
  }

  // Handle invalid file type errors
  if (err.message && err.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file type. Only CSV and XLSX files are accepted.'
    });
  }

  // Handle malformed JSON in request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.'
    });
  }

  // Generic error response
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Something went wrong. Please try again later.'
  });
});

// Start the server on specified port
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`OCSMS Backend running on port ${PORT}`);
});

module.exports = app;
