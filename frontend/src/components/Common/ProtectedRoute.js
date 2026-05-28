/**
 * ProtectedRoute Component
 * ========================
 * Higher-order component that enforces authentication and role-based access control
 * 
 * Usage:
 * <ProtectedRoute roles={['student', 'faculty_officer']}>
 *   <SomeComponent />
 * </ProtectedRoute>
 * 
 * Behavior:
 * - If not logged in: Redirects to /login
 * - If loading auth: Shows loading spinner (prevents flash of login page)
 * - If user doesn't have required role: Redirects to /unauthorized
 * - Otherwise: Renders the child component
 */

import React from 'react';
import { Navigate } from 'react-router-dom'; // For redirects
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner'; // Loading indicator component

/**
 * ProtectedRoute
 * 
 * Props:
 * - children: Component to render if authorized
 * - roles: Array of allowed user roles (e.g., ['admin', 'cost_officer'])
 *         If omitted, any authenticated user can access
 */
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  // If still checking authentication, show loading spinner
  // Prevents flashing of unauthorized content during auth verification
  if (loading) return <LoadingSpinner fullPage />;
  
  // If no user logged in, redirect to login page
  if (!user) return <Navigate to="/login" replace />;
  
  // If roles specified but user doesn't have any of them, show unauthorized
  // Example: User has 'student' role but page requires 'admin' role
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  // User is authenticated and has required role - render component
  return children;
}
