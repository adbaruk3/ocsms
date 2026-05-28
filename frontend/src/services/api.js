/**
 * API Service
 * ===========
 * Centralized HTTP client for all backend API requests
 * 
 * Features:
 * - Automatic JWT token attachment to all requests
 * - Global error handling and 401 redirects
 * - Timeout protection (15 seconds)
 * - Error message formatting
 * 
 * All API calls go through this service using Axios
 */

import axios from 'axios';

/**
 * Create Axios instance with base URL
 * baseURL defaults to '/api' or uses REACT_APP_API_URL environment variable
 * timeout: 15 seconds - requests that exceed this are aborted
 */
const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 15000,
});

/**
 * Request Interceptor
 * Automatically adds JWT token to Authorization header before each request
 * This ensures all API calls are authenticated
 */
API.interceptors.request.use(
  (config) => {
    // Get JWT token from localStorage (saved during login)
    const token = localStorage.getItem('ocsms_token');
    // Add token to Authorization header in "Bearer <token>" format
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor
 * Handles errors globally, including 401 unauthorized responses
 * 
 * Logic:
 * - 401 errors: User token expired/invalid -> redirect to login
 * - Exception: Don't redirect if response is a "deactivated account" message
 * - Exception: Don't redirect on login request itself (would be redundant)
 */
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isDeactivated = error.response?.data?.deactivated;
    const isLoginRequest = error.config?.url?.includes('/auth/login');

    // Auto-redirect to login on 401 (unauthorized) - unless special cases apply
    // Prevents infinite redirects on login page or deactivation notices
    if (status === 401 && !isDeactivated && !isLoginRequest) {
      // Clear stored token and user data
      localStorage.removeItem('ocsms_token');
      localStorage.removeItem('ocsms_user');
      // Redirect to login page
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

/**
 * getApiErrorMessage() - Format error messages for display
 * 
 * Extracts meaningful error message from API response
 * Used in components to show user-friendly error notifications
 * 
 * Priority:
 * 1. Backend error message (if provided)
 * 2. Array of validation errors (formatted)
 * 3. Network error message
 * 4. Default message
 */
export const getApiErrorMessage = (error, defaultMessage = 'Something went wrong. Please try again.') => {
  // Check for error message from backend
  if (error?.response?.data?.message) return error.response.data.message;
  // Check for array of validation errors (e.g., from form validation)
  if (Array.isArray(error?.response?.data?.errors)) {
    return error.response.data.errors
      .map((err) => (err.field ? `${err.field}: ${err.message}` : err.message))
      .join(' ');
  }
  // Check for network/Axios error
  if (error?.message) return error.message;
  // Return default if nothing else available
  return defaultMessage;
};

/**
 * ===== AUTHENTICATION API =====
 * Routes for user authentication and profile management
 */
export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  logout: () => API.post('/auth/logout'),
  getMe: () => API.get('/auth/me'),
  changePassword: (data) => API.put('/auth/change-password', data),
  updateProfile: (data) => API.put('/auth/profile', data),
};

/**
 * ===== AGREEMENTS API =====
 * Routes for cost sharing agreements
 * Workflow: Submit -> Faculty Review/Verify -> Cost Assignment -> Payment
 */
export const agreementAPI = {
  submit: (data) => API.post('/agreements', data), // Student submits agreement
  getMy: () => API.get('/agreements/my'), // Get student's agreements
  getAll: (params) => API.get('/agreements', { params }), // Get all agreements (filtered)
  getById: (id) => API.get(`/agreements/${id}`), // Get specific agreement
  verify: (id, data) => API.put(`/agreements/${id}/verify`, data), // Faculty verifies agreement
};

/**
 * ===== COSTS API =====
 * Routes for cost assignment and cost structures
 * Faculty creates cost structures; Cost officer assigns to agreements
 */
export const costAPI = {
  assign: (data) => API.post('/costs/assign', data), // Assign cost to agreement
  updateCost: (id, data) => API.put(`/costs/${id}`, data), // Update cost details
  createStructure: (data) => API.post('/costs/structure', data), // Create department cost structure
  getAll: (params) => API.get('/costs', { params }), // Get all cost structures
  getVerifiedAgreements: () => API.get('/costs/verified-agreements'), // Get agreements ready for cost assignment
  getDepartments: () => API.get('/costs/departments'), // Get list of departments
  getAssignedCosts: () => API.get('/costs/assigned'), // Get assigned costs
};

/**
 * ===== PAYMENTS API =====
 * Routes for payment recording and tracking
 * IMPORTANT: Only full payments allowed - no partial payments
 */
export const paymentAPI = {
  record: (data) => API.post('/payments', data), // Record full payment (MUST equal total cost)
  getAll: (params) => API.get('/payments', { params }), // Get all payments (paginated)
  getByStudent: (studentId) => API.get(`/payments/student/${studentId}`), // Get student's payments
  getUnpaid: (params) => API.get('/payments/unpaid', { params }), // Get unpaid agreements awaiting payment
};

/**
 * ===== ALUMNI API =====
 * Routes for alumni operations and grade report tracking
 * Alumni officers mark students and issue grade reports
 */
export const alumniAPI = {
  getPaidStudents: (params) => API.get('/alumni/paid-students', { params }), // Get students with full payments
  markGradeReportGiven: (studentId, data) => API.put(`/alumni/grade-report/${studentId}`, data), // Mark grade report as issued
  getGivenReports: (params) => API.get('/alumni/given-reports', { params }), // Get list of issued grade reports
};

/**
 * ===== ADMIN API =====
 * Routes for system administration
 * Admin can manage users, view logs, and control system settings
 */
export const adminAPI = {
  getUsers: (params) => API.get('/admin/users', { params }), // Get all users (paginated)
  createUser: (data) => API.post('/admin/users', data), // Create new user
  updateUser: (id, data) => API.put(`/admin/users/${id}`, data), // Update user details
  resetPassword: (id, data) => API.put(`/admin/users/${id}/reset-password`, data), // Reset user password
  deleteUser: (id) => API.delete(`/admin/users/${id}`), // Deactivate/delete user
  getLogs: (params) => API.get('/admin/logs', { params }), // Get activity logs
  getPasswordResetRequests: () => API.get('/admin/password-reset-requests'), // Get pending password resets
  deletePasswordResetRequest: (logId) => API.delete(`/admin/password-reset-requests/${logId}`), // Approve/deny password reset
  getDeactivatedStudents: (params) => API.get('/admin/deactivated-students', { params }), // Get deactivated students
  reactivateStudent: (studentId) => API.put(`/admin/deactivated-students/${studentId}/reactivate`),
};

// ===== REGISTRAR =====
export const registrarAPI = {
  uploadStudents: (formData) => API.post('/registrar/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000, // 2 minutes for bulk upload
  }),
  getStudents: (params) => API.get('/registrar/students', { params }),
  createStudent: (data) => API.post('/registrar/students', data),
  updateStudent: (id, data) => API.put(`/registrar/students/${id}`, data),
  resetStudentPassword: (id) => API.put(`/registrar/students/${id}/reset-password`),
  deleteStudent: (id) => API.delete(`/registrar/students/${id}`),
  clearAllStudents: () => API.delete('/registrar/students'),
};

// ===== REPORTS =====
export const reportAPI = {
  getSummary: (params) => API.get('/reports/summary', { params }),
  getFinancial: (params) => API.get('/reports/financial', { params }),
  getUnpaidByDepartment: (deptId, params) => API.get(`/reports/unpaid/${deptId}`, { params }),
};

// ===== STUDENTS =====
export const studentAPI = {
  getProfile: () => API.get('/students/profile'),
  getById: (id) => API.get(`/students/${id}`),
};

// ===== DEPARTMENTS =====
export const departmentAPI = {
  getAll: () => API.get('/departments'),
  getAssigned: () => API.get('/departments/assigned'),
  create: (data) => API.post('/departments', data),
  update: (id, data) => API.put(`/departments/${id}`, data),
  delete: (id) => API.delete(`/departments/${id}`),
};

export default API;
