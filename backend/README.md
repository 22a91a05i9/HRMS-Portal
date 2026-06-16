# HRMS Portal Backend

Python FastAPI backend for the HRMS React frontend. It uses PostgreSQL through SQLAlchemy and seeds its first data from the existing `frontend/src/data/*.json` files.

## Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Edit `.env` if your PostgreSQL username, password, host, port, or database name is different:

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/hrms_portal
```

Create the database in PostgreSQL:

```sql
CREATE DATABASE hrms_portal;
```

Then start the API:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000/docs` to test the endpoints.

## Service-style modules

The backend is now being split toward a microservice-friendly layout while still running as one FastAPI app:

```txt
app/
  main.py
  modules/
    attendance/ attendance data and mark attendance
    candidate/  login, signup, forgot/reset password, candidate dashboard, onboarding, offer review
    claims/     reimbursements and claim approval
    compliance/ PF/ESI and tax declaration
    employee/   employee dashboard, profile, personal, employment, bank/KYC
    leave/      leave dashboard, apply leave, leave approvals
    payroll/    employee payroll and admin payroll
    shared.py   shared request payload and portal_data helpers
    timesheet/  timesheet data and submit timesheet
```

Current candidate/auth endpoints:

```txt
POST /api/auth/login
POST /api/auth/signup
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
GET  /api/candidate/dashboard
GET  /api/candidate/onboarding
POST /api/candidate/onboarding/save
GET  /api/candidate/offer-review
POST /api/candidate/offer-review/submit
```

Employee, attendance, leave, payroll, claims, tax, and compliance routes now live in their own domain modules.

## Database tables

On startup, the backend runs `Base.metadata.create_all()` and creates the required HRMS tables if they do not already exist. The schema now includes:

- Authentication and audit: `users`, `audit_logs`, `notifications`
- Employee master data: `employees`, `departments`, `designations`
- Employee profile data: `employee_personal_profiles`, `employee_family_members`, `employee_documents`, `employee_employment_profiles`, `employee_compensations`, `employee_certifications`
- Payroll and compliance: `employee_bank_accounts`, `employee_kyc_documents`, `kyc_compliances`, `payroll_runs`, `payslips`, `earnings_arrears`, `loan_advances`, `reimbursement_claims`, `statutory_contributions`, `tax_declarations`
- Attendance and leave: `attendance_records`, `leave_types`, `leave_balances`, `leave_requests`, `weekly_schedules`
- Timesheets and app data: `timesheet_entries`, `timesheet_periods`, `app_settings`, `portal_data`

The current frontend API responses still read from `portal_data` so existing screens keep working. The normalized tables are seeded from the same JSON files in `frontend/src/data` and are ready for dedicated CRUD endpoints.
