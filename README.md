# OCSMS — Online Cost Sharing Management System
**Bahir Dar University, Bahir Dar Institute of Technology**

---

## Stack
- **Frontend**: React 18, React Router 6, Axios, Bootstrap 5
- **Backend**: Node.js, Express.js, JWT
- **Database**: MySQL 8
- frontend

---

## Project Structure
```
ocsms/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── database/schema.sql
│   ├── .env
│   └── server.js
└── frontend/
    ├── src/
    │   ├── context/AuthContext.js
    │   ├── services/api.js
    │   ├── components/
    │   └── pages/
    └── public/index.html
```

---

## Setup

### 1. Backend
```powershell
# Edit ocsms/backend/.env with your MySQL credentials
npm run dev --prefix ocsms/backend
```

### 2. Frontend
```powershell
npm start --prefix ocsms/frontend
```

---

## Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `Admin@1234` |
| Students | `[StudentID]` | `BDU@[StudentID]` |
| Staff | set by admin | `BDU@1234` |

> Change the admin password after first login via the Change Password option in the sidebar.

---

## User Roles

| Role (DB) | Description |
|-----------|-------------|
| `admin` | Full system access |
| `registrar` | Upload & manage students |
| `faculty_officer` | Verify/reject agreements |
| `cost_officer` | Assign costs to agreements |
| `revenue_officer` | Record payments |
| `alumni_officer` | Issue grade report clearances |
| `student` | Submit agreement, view cost & payment |

---

## System Workflow

```
Registrar uploads students (Excel)
    ↓
Student logs in → Submits Agreement (PENDING)
    ↓
Faculty Officer reviews → VERIFIED or REJECTED
    ↓
Cost Officer assigns fees → APPROVED
    ↓
Revenue Officer records full payment
    ↓
Alumni Officer marks grade report as GIVEN
```

---

## API Endpoints

| Method | Endpoint | Role |
|--------|----------|------|
| POST | `/api/auth/login` | All |
| GET | `/api/auth/me` | All |
| POST | `/api/agreements` | Student |
| GET | `/api/agreements` | Faculty, Cost Officer, Admin |
| PUT | `/api/agreements/:id/verify` | Faculty Officer |
| POST | `/api/costs/assign` | Cost Officer |
| POST | `/api/costs/structure` | Cost Officer |
| GET | `/api/costs` | Cost Officer, Revenue, Admin |
| POST | `/api/payments` | Revenue Officer |
| GET | `/api/payments` | Revenue, Admin |
| GET | `/api/alumni/paid-students` | Alumni Officer |
| PUT | `/api/alumni/grade-report/:id` | Alumni Officer |
| GET | `/api/admin/users` | Admin |
| POST | `/api/registrar/upload` | Registrar |
| GET | `/api/reports/summary` | Admin |
| GET | `/api/reports/financial` | Cost Officer, Admin |

---

## Excel Upload Format (Registrar)

| Column | Required | Example |
|--------|----------|---------|
| Student ID | ✅ | BDU1404800 |
| Full Name | ✅ | Abebe Kebede Alemu |
| First Name | | Abebe |
| Father Name | | Kebede |
| Grandfather Name | | Alemu |
| Gender | ✅ | Male |
| Department | ✅ | Software Engineering |
| Faculty | | Faculty of Engineering |
| Program | | Regular |
| Year | | 1 |
| Academic Year | | 2026/27 |
| Phone | | 0912345678 |
| Email | | student@bdu.edu.et |
