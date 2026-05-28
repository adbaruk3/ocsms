-- ============================================================
-- OCSMS Database Schema
-- Bahir Dar University - Bahir Dar Institute of Technology
-- ============================================================

CREATE DATABASE IF NOT EXISTS ocsms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ocsms_db;

-- ============================================================
-- USERS TABLE (all system users with roles)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(150) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  role ENUM('admin', 'registrar', 'faculty_officer', 'cost_share_officer', 'revenue_officer', 'alumni_officer', 'student') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- DEPARTMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  code VARCHAR(20) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- USER DEPARTMENTS TABLE (faculty officers assigned to departments)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  department_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_dept (user_id, department_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- ============================================================
-- STUDENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  student_id VARCHAR(50) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  father_name VARCHAR(100) NOT NULL DEFAULT '',
  grandfather_name VARCHAR(100) NOT NULL DEFAULT '',
  full_name VARCHAR(200) NOT NULL,
  gender ENUM('Male', 'Female') NOT NULL,
  faculty VARCHAR(150),
  department_id INT NOT NULL,
  enrollment_type VARCHAR(100) NOT NULL DEFAULT 'Regular',
  year_of_study INT NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  year_of_graduation INT,
  phone VARCHAR(20),
  email VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- ============================================================
-- COST AGREEMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS cost_agreements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL UNIQUE,
  -- Personal info snapshot at submission
  full_name VARCHAR(200) NOT NULL,
  student_number VARCHAR(50) NOT NULL,
  department VARCHAR(150) NOT NULL,
  program VARCHAR(100) NOT NULL,
  year_of_study INT NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  gender ENUM('Male', 'Female') NOT NULL,
  region VARCHAR(100),
  woreda VARCHAR(100),
  kebele VARCHAR(100),
  phone VARCHAR(20),
  -- Agreement details
  has_scholarship BOOLEAN DEFAULT FALSE,
  scholarship_type VARCHAR(100),
  parent_income DECIMAL(12,2),
  family_size INT,
  remarks TEXT,
  -- Status tracking
  status ENUM('PENDING', 'VERIFIED', 'REJECTED', 'COST_ASSIGNED') DEFAULT 'PENDING',
  rejection_reason TEXT,
  verified_by INT,
  verified_at DATETIME,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- COST STRUCTURES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS cost_structures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL UNIQUE,
  agreement_id INT NOT NULL,
  education_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  food_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  dormitory_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  exit_exam_fee DECIMAL(12,2) NOT NULL DEFAULT 500.00,
  total_amount DECIMAL(12,2) GENERATED ALWAYS AS (education_fee + food_fee + dormitory_fee + exit_exam_fee) STORED,
  academic_year VARCHAR(20) NOT NULL,
  assigned_by INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (agreement_id) REFERENCES cost_agreements(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id)
);

-- ============================================================
-- PAYMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL UNIQUE,
  cost_structure_id INT NOT NULL,
  amount_paid DECIMAL(12,2) NOT NULL,
  payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  receipt_number VARCHAR(100) UNIQUE NOT NULL,
  payment_method ENUM('bank_transfer', 'cash', 'online') DEFAULT 'bank_transfer',
  bank_reference VARCHAR(200),
  recorded_by INT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (cost_structure_id) REFERENCES cost_structures(id) ON DELETE CASCADE,
  FOREIGN KEY (recorded_by) REFERENCES users(id)
);

-- ============================================================
-- GRADE REPORT CLEARANCE TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS grade_report_clearances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL UNIQUE,
  payment_id INT NOT NULL,
  status ENUM('PENDING', 'GIVEN') DEFAULT 'PENDING',
  given_by INT,
  given_at DATETIME,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
  FOREIGN KEY (given_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- ACTIVITY LOGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INT,
  description TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_students_department_id ON students(department_id);
CREATE INDEX idx_user_departments_user ON user_departments(user_id);
CREATE INDEX idx_user_departments_dept ON user_departments(department_id);
CREATE INDEX idx_agreements_status ON cost_agreements(status);
CREATE INDEX idx_payments_receipt ON payments(receipt_number);
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at);

-- ============================================================
-- DEFAULT ADMIN USER (password: password)
-- ============================================================
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@bdu.edu.et', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', 'admin');
-- NOTE: Default password is "password" — change it immediately after first login via Admin > Profile
