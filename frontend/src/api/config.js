import appConfig from './config.json'

export const API_BASE_URL = import.meta.env.VITE_API_URL || appConfig.apiBaseUrl

export const API_ENDPOINTS = {
  LOGIN: appConfig.endpoints.login,
  SIGNUP: appConfig.endpoints.signup,
  FORGOT_PASSWORD: appConfig.endpoints.forgotPassword,
  RESET_PASSWORD: appConfig.endpoints.resetPassword,
  CANDIDATE_DASHBOARD: appConfig.endpoints.candidateDashboard,
  CANDIDATE_ONBOARDING: appConfig.endpoints.candidateOnboarding,
  SAVE_CANDIDATE_ONBOARDING: appConfig.endpoints.saveCandidateOnboarding,
  CANDIDATE_OFFER_REVIEW: appConfig.endpoints.candidateOfferReview,
  SUBMIT_CANDIDATE_OFFER_REVIEW: appConfig.endpoints.submitCandidateOfferReview,
  EMPLOYEE_DASHBOARD: appConfig.endpoints.employeeDashboard,
  EMPLOYEE_PROFILE: appConfig.endpoints.employeeProfile,
  PERSONAL_INFO: appConfig.endpoints.personalInfo,
  EMPLOYMENT_INFO: appConfig.endpoints.employmentInfo,
  BANK_KYC: appConfig.endpoints.bankKyc,
  ATTENDANCE: appConfig.endpoints.attendance,
  MARK_ATTENDANCE: appConfig.endpoints.markAttendance,
  LEAVE_MANAGEMENT: appConfig.endpoints.leaveManagement,
  APPLY_LEAVE: appConfig.endpoints.applyLeave,
  LEAVE_APPROVALS: appConfig.endpoints.leaveApprovals,
  TIME_SHEET: appConfig.endpoints.timeSheet,
  SUBMIT_TIMESHEET: appConfig.endpoints.submitTimesheet,
  PAYROLL_DASHBOARD: appConfig.endpoints.payrollDashboard,
  PAYROLL_PORTAL: appConfig.endpoints.payrollPortal,
  PAY_SLIPS: appConfig.endpoints.paySlips,
  EARNINGS_ARREARS: appConfig.endpoints.earningsArrears,
  LOANS_ADVANCES: appConfig.endpoints.loansAdvances,
  PAYROLL_ADMIN_DASHBOARD: appConfig.endpoints.payrollAdminDashboard,
  PAYROLL_ADMIN_OVERVIEW: appConfig.endpoints.payrollAdminOverview,
  PAYROLL_ADMIN_PROCESSING: appConfig.endpoints.payrollAdminProcessing,
  PAYROLL_ADMIN_REPORTS: appConfig.endpoints.payrollAdminReports,
  PAYROLL_ADMIN_REIMBURSEMENTS: appConfig.endpoints.payrollAdminReimbursements,
  PAYROLL_ADMIN_APPROVALS: appConfig.endpoints.payrollAdminApprovals,
  REIMBURSEMENTS: appConfig.endpoints.reimbursements,
  APPROVE_CLAIM: appConfig.endpoints.approveClaim,
  PF_ESI: appConfig.endpoints.pfEsi,
  IT_DECLARATION: appConfig.endpoints.itDeclaration,
  SUBMIT_IT_DECLARATION: appConfig.endpoints.submitItDeclaration,
}

export const REQUEST_TIMEOUT = appConfig.requestTimeout

export const RETRY_CONFIG = {
  maxRetries: appConfig.retry.maxRetries,
  retryDelay: appConfig.retry.retryDelay,
}
