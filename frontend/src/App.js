/**
 * App Component
 * ==============
 * Main application component that sets up routing for all pages
 * 
 * Structure:
 * - AuthProvider: Manages user authentication state
 * - BrowserRouter: Enables client-side routing
 * - Routes: Define all application pages and access control
 * - ProtectedRoute: Wraps pages to enforce role-based access
 * 
 * User Roles:
 * - student: Applies for cost sharing agreements
 * - faculty_officer: Reviews and approves agreements
 * - cost_officer: Assigns costs to approved agreements
 * - revenue_officer: Records payments
 * - alumni_officer: Marks students and issues grade reports
 * - admin: System administration (users, logs, departments)
 * - registrar: Manages student enrollment
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify'; // Toast notifications library
import 'react-toastify/dist/ReactToastify.css';

// Global context for authentication
import { AuthProvider } from './context/AuthContext';
// Component to protect routes from unauthorized access
import ProtectedRoute from './components/Common/ProtectedRoute';

// Public pages (no authentication required)
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ChangePassword from './pages/ChangePassword';

// Student pages - for students to manage agreements and payments
import StudentDashboard from './pages/student/StudentDashboard';
import AgreementForm from './pages/student/AgreementForm';
import StudentCost from './pages/student/StudentCost';
import PaymentStatus from './pages/student/PaymentStatus';

// Faculty pages - for faculty officers to review agreements
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import AgreementReview from './pages/faculty/AgreementReview';
import VerifiedAgreements from './pages/faculty/VerifiedAgreements';
import AssignedStudents from './pages/faculty/AssignedStudents';

// Cost Officer pages - for cost officers to assign costs
import CostOfficerDashboard from './pages/cost-officer/CostOfficerDashboard';
import AssignCost from './pages/cost-officer/AssignCost';
import FinancialReport from './pages/cost-officer/FinancialReport';
import VerifiedStudents from './pages/cost-officer/VerifiedStudents';

// Revenue Officer pages - for revenue officers to record payments
import RevenueDashboard from './pages/revenue/RevenueDashboard';
import RecordPayment from './pages/revenue/RecordPayment';
import PaymentList from './pages/revenue/PaymentList';

// Alumni Officer pages - for alumni officers to track grade reports
import AlumniDashboard from './pages/alumni/AlumniDashboard';
import GivenReports from './pages/alumni/GivenReports';
import PaidStudents from './pages/alumni/PaidStudents';

// Admin pages - for administrators to manage the system
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import AdminStudents from './pages/admin/AdminStudents';
import AdminReports from './pages/admin/AdminReports';
import ActivityLogs from './pages/admin/ActivityLogs';
import ManageDepartments from './pages/admin/ManageDepartments';
import DeactivatedStudents from './pages/admin/DeactivatedStudents';

// Registrar pages - for registrars to manage students
import RegistrarDashboard from './pages/registrar/RegistrarDashboard';
import UploadStudents from './pages/registrar/UploadStudents';
import ManageStudents from './pages/registrar/ManageStudents';

// All user roles for access control
const ALL_ROLES = ['student', 'faculty_officer', 'cost_officer', 'revenue_officer', 'alumni_officer', 'admin', 'registrar'];

/**
 * App() - Main application component
 * 
 * Sets up the routing structure and page access control
 */
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          {/* Default route redirects to login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          {/* 403 Unauthorized page - shown when user lacks required role */}
          <Route path="/unauthorized" element={
            <div className="d-flex align-items-center justify-content-center min-vh-100">
              <div className="text-center">
                <h3>403 - Access Denied</h3>
                <p className="text-muted">You don't have permission to view this page.</p>
                <a href="/login" className="btn btn-primary">Back to Login</a>
              </div>
            </div>
          } />

          {/* Change Password — Available to all authenticated users */}
          <Route path="/change-password" element={
            <ProtectedRoute roles={ALL_ROLES}><ChangePassword /></ProtectedRoute>
          } />

          {/* ===== STUDENT ROUTES ===== */}
          {/* Students can view dashboard, submit agreements, check costs, and see payment status */}
          <Route path="/student/dashboard" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/agreement" element={<ProtectedRoute roles={['student']}><AgreementForm /></ProtectedRoute>} />
          <Route path="/student/cost" element={<ProtectedRoute roles={['student']}><StudentCost /></ProtectedRoute>} />
          <Route path="/student/payment" element={<ProtectedRoute roles={['student']}><PaymentStatus /></ProtectedRoute>} />

          {/* ===== FACULTY ROUTES ===== */}
          {/* Faculty officers review agreements submitted by students */}
          <Route path="/faculty/dashboard" element={<ProtectedRoute roles={['faculty_officer']}><FacultyDashboard /></ProtectedRoute>} />
          <Route path="/faculty/agreements" element={<ProtectedRoute roles={['faculty_officer']}><AgreementReview /></ProtectedRoute>} />
          <Route path="/faculty/verified-agreements" element={<ProtectedRoute roles={['faculty_officer']}><VerifiedAgreements /></ProtectedRoute>} />
          <Route path="/faculty/students" element={<ProtectedRoute roles={['faculty_officer']}><AssignedStudents /></ProtectedRoute>} />

          {/* ===== COST OFFICER ROUTES ===== */}
          {/* Cost officers assign costs to verified agreements */}
          <Route path="/cost-officer/dashboard" element={<ProtectedRoute roles={['cost_officer']}><CostOfficerDashboard /></ProtectedRoute>} />
          <Route path="/cost-officer/agreements" element={<ProtectedRoute roles={['cost_officer']}><AssignCost /></ProtectedRoute>} />
          <Route path="/cost-officer/verified-students" element={<ProtectedRoute roles={['cost_officer']}><VerifiedStudents /></ProtectedRoute>} />
          <Route path="/cost-officer/costs" element={<Navigate to="/cost-officer/agreements" replace />} />
          <Route path="/cost-officer/reports" element={<ProtectedRoute roles={['cost_officer']}><FinancialReport /></ProtectedRoute>} />

          {/* ===== REVENUE OFFICER ROUTES ===== */}
          {/* Revenue officers record full payments from students */}
          <Route path="/revenue/dashboard" element={<ProtectedRoute roles={['revenue_officer']}><RevenueDashboard /></ProtectedRoute>} />
          <Route path="/revenue/unpaid" element={<ProtectedRoute roles={['revenue_officer']}><RecordPayment /></ProtectedRoute>} />
          <Route path="/revenue/payments" element={<ProtectedRoute roles={['revenue_officer']}><PaymentList /></ProtectedRoute>} />

          {/* ===== ALUMNI OFFICER ROUTES ===== */}
          {/* Alumni officers track paid students and issue grade reports */}
          <Route path="/alumni/dashboard" element={<ProtectedRoute roles={['alumni_officer']}><AlumniDashboard /></ProtectedRoute>} />
          <Route path="/alumni/paid-students" element={<ProtectedRoute roles={['alumni_officer']}><PaidStudents /></ProtectedRoute>} />
          <Route path="/alumni/given-reports" element={<ProtectedRoute roles={['alumni_officer']}><GivenReports /></ProtectedRoute>} />

          {/* ===== ADMIN ROUTES ===== */}
          {/* Administrators manage users, audit logs, and system settings */}
          <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><ManageUsers /></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute roles={['admin']}><AdminStudents /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={['admin']}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/logs" element={<ProtectedRoute roles={['admin']}><ActivityLogs /></ProtectedRoute>} />
          <Route path="/admin/departments" element={<ProtectedRoute roles={['admin']}><ManageDepartments /></ProtectedRoute>} />
          <Route path="/admin/deactivated-students" element={<ProtectedRoute roles={['admin']}><DeactivatedStudents /></ProtectedRoute>} />

          {/* ===== REGISTRAR ROUTES ===== */}
          {/* Registrars manage student enrollment and upload student data */}
          <Route path="/registrar/dashboard" element={<ProtectedRoute roles={['registrar']}><RegistrarDashboard /></ProtectedRoute>} />
          <Route path="/registrar/upload" element={<ProtectedRoute roles={['registrar']}><UploadStudents /></ProtectedRoute>} />
          <Route path="/registrar/students" element={<ProtectedRoute roles={['registrar']}><ManageStudents /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
      {/* Toast notifications - appears in top right corner */}
      <ToastContainer position="top-right" autoClose={15000} hideProgressBar={false} pauseOnHover={true} draggable={true} />
    </AuthProvider>
  );
}

export default App;
