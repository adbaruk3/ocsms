/**
 * Database Configuration
 * ======================
 * MySQL connection pool setup
 * 
 * Uses connection pooling for better performance:
 * - Maintains multiple connections ready to use
 * - Reuses connections instead of creating new ones
 * - Improves response time for database queries
 */

const mysql = require('mysql2/promise');

// Create connection pool with environment variables
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost', // MySQL server address
  port: process.env.DB_PORT || 3306, // MySQL server port
  user: process.env.DB_USER || 'root', // Database username
  password: process.env.DB_PASSWORD || '', // Database password
  database: process.env.DB_NAME || 'ocsms_db', // Database name
  waitForConnections: true, // Wait if no connection available
  connectionLimit: 10, // Maximum number of connections in pool
  queueLimit: 0, // Unlimited queue for connection requests
  timezone: '+00:00' // Use UTC timezone for consistency
});

// Test connection on startup
pool.getConnection()
  .then(conn => {
    console.log('MySQL connected successfully');
    conn.release();
  })
  .catch(err => {
    console.error('MySQL connection error:', err.message);
  });

module.exports = pool;
