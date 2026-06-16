import { API_BASE_URL, API_ENDPOINTS } from './config'

const JSON_FALLBACKS = {
  [API_ENDPOINTS.CANDIDATE_DASHBOARD]: () => import('../data/candidate-dashboard.json'),
  [API_ENDPOINTS.CANDIDATE_ONBOARDING]: () => import('../data/candidate-flow.json'),
  [API_ENDPOINTS.CANDIDATE_OFFER_REVIEW]: () => import('../data/candidate-offer-review.json'),
  [API_ENDPOINTS.EMPLOYEE_DASHBOARD]: () => import('../data/employee-dashboard.json'),
  [API_ENDPOINTS.EMPLOYEE_PROFILE]: () => import('../data/employee-personal-info.json'),
  [API_ENDPOINTS.PERSONAL_INFO]: () => import('../data/personal-info.json'),
  [API_ENDPOINTS.EMPLOYMENT_INFO]: () => import('../data/employment-info.json'),
  [API_ENDPOINTS.BANK_KYC]: () => import('../data/employee-payroll-bank-kyc.json'),
  [API_ENDPOINTS.ATTENDANCE]: () => import('../data/attendance-data.json'),
  [API_ENDPOINTS.LEAVE_MANAGEMENT]: () => import('../data/leave-management.json'),
  [API_ENDPOINTS.LEAVE_APPROVALS]: () => import('../data/leave-approvals.json'),
  [API_ENDPOINTS.TIME_SHEET]: () => import('../data/time-sheet.json'),
  [API_ENDPOINTS.PAYROLL_DASHBOARD]: () => import('../data/payroll-dashboard.json'),
  [API_ENDPOINTS.PAYROLL_PORTAL]: () => import('../data/employee-payroll-portal.json'),
  [API_ENDPOINTS.PAY_SLIPS]: () => import('../data/employee-payroll-payslips.json'),
  [API_ENDPOINTS.EARNINGS_ARREARS]: () => import('../data/employee-payroll-earnings.json'),
  [API_ENDPOINTS.LOANS_ADVANCES]: () => import('../data/employee-payroll-loans.json'),
  [API_ENDPOINTS.REIMBURSEMENTS]: () => import('../data/employee-payroll-reimbursements.json'),
  [API_ENDPOINTS.PF_ESI]: () => import('../data/employee-payroll-statutory.json'),
  [API_ENDPOINTS.IT_DECLARATION]: () => import('../data/employee-payroll-it-declaration.json'),
}

async function fallbackData(endpoint) {
  const loader = JSON_FALLBACKS[endpoint]
  if (!loader) return null
  const data = await loader()
  return data.default
}

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })

  if (!response.ok) {
    let message = `API request failed: ${response.status}`
    try {
      const errorData = await response.json()
      message = errorData.detail || message
    } catch {
      // Keep the status-based message if the server did not return JSON.
    }
    throw new Error(message)
  }

  return response.json()
}

async function getWithFallback(endpoint) {
  try {
    return await request(endpoint)
  } catch (error) {
    const fallback = await fallbackData(endpoint)
    if (fallback) return fallback
    throw error
  }
}

async function post(endpoint, data = {}) {
  return request(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export const loginUser = async ({ email, password }) => post(API_ENDPOINTS.LOGIN, { email, password })

export const signupUser = async ({ email, password, name }) => post(API_ENDPOINTS.SIGNUP, { email, password, name })

export const forgotPasswordUser = async ({ email }) => post(API_ENDPOINTS.FORGOT_PASSWORD, { email })

export const resetPasswordUser = async ({ token, new_password, confirm_password }) =>
  post(API_ENDPOINTS.RESET_PASSWORD, { token, new_password, confirm_password })

export const fetchCandidateDashboard = async () => getWithFallback(API_ENDPOINTS.CANDIDATE_DASHBOARD)
export const fetchCandidateOnboarding = async () => getWithFallback(API_ENDPOINTS.CANDIDATE_ONBOARDING)
export const saveCandidateOnboardingApi = async (data) => post(API_ENDPOINTS.SAVE_CANDIDATE_ONBOARDING, { data })
export const fetchCandidateOfferReview = async () => getWithFallback(API_ENDPOINTS.CANDIDATE_OFFER_REVIEW)
export const submitCandidateOfferReviewApi = async (data) => post(API_ENDPOINTS.SUBMIT_CANDIDATE_OFFER_REVIEW, { data })

export const fetchEmployeeDashboardData = async () => getWithFallback(API_ENDPOINTS.EMPLOYEE_DASHBOARD)
export const fetchPersonalInfo = async () => getWithFallback(API_ENDPOINTS.PERSONAL_INFO)
export const fetchEmploymentInfo = async () => getWithFallback(API_ENDPOINTS.EMPLOYMENT_INFO)
export const fetchPayrollDashboard = async () => getWithFallback(API_ENDPOINTS.PAYROLL_DASHBOARD)
export const fetchEmployeePayrollPortal = async () => getWithFallback(API_ENDPOINTS.PAYROLL_PORTAL)
export const fetchAttendanceData = async () => getWithFallback(API_ENDPOINTS.ATTENDANCE)
export const fetchLeaveManagement = async () => getWithFallback(API_ENDPOINTS.LEAVE_MANAGEMENT)
export const fetchLeaveApprovals = async () => getWithFallback(API_ENDPOINTS.LEAVE_APPROVALS)
export const fetchTimeSheet = async () => getWithFallback(API_ENDPOINTS.TIME_SHEET)
export const fetchPaySlips = async () => getWithFallback(API_ENDPOINTS.PAY_SLIPS)
export const fetchEarningsArrears = async () => getWithFallback(API_ENDPOINTS.EARNINGS_ARREARS)
export const fetchLoansAdvances = async () => getWithFallback(API_ENDPOINTS.LOANS_ADVANCES)
export const fetchReimbursements = async () => getWithFallback(API_ENDPOINTS.REIMBURSEMENTS)
export const fetchItDeclaration = async () => getWithFallback(API_ENDPOINTS.IT_DECLARATION)

export const markAttendanceApi = async () => post(API_ENDPOINTS.MARK_ATTENDANCE)
export const applyLeaveApi = async (data) => post(API_ENDPOINTS.APPLY_LEAVE, { data })
export const submitTimeSheetApi = async (data) => post(API_ENDPOINTS.SUBMIT_TIMESHEET, { data })
export const approveClaimApi = async (data) => post(API_ENDPOINTS.APPROVE_CLAIM, { data })
export const submitItDeclarationApi = async (data) => post(API_ENDPOINTS.SUBMIT_IT_DECLARATION, { data })
