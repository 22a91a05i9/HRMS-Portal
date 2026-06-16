import candidateFlowData from './data/candidate-flow.json'
import candidateDashboardData from './data/candidate-dashboard.json'
import candidateOfferReviewData from './data/candidate-offer-review.json'
import employeeDashboardData from './data/employee-dashboard.json'
import employeePersonalInfoData from './data/employee-personal-info.json'
import employeeEmploymentInfoData from './data/employment-info.json'
import attendanceData from './data/attendance-data.json'
import employeeAttendanceData from './data/employee-attendance.json'
import leaveManagementData from './data/leave-management.json'
import timeSheetData from './data/time-sheet.json'
import employeePayrollPortalData from './data/employee-payroll-portal.json'
import payrollDashboardData from './data/payroll-dashboard.json'
import payslipsData from './data/employee-payroll-payslips.json'
import earningsData from './data/employee-payroll-earnings.json'
import loansData from './data/employee-payroll-loans.json'
import taxFormData from './data/employee-payroll-tax-form16.json'
import itDeclarationData from './data/employee-payroll-it-declaration.json'
import reimbursementsData from './data/employee-payroll-reimbursements.json'
import insuranceData from './data/employee-payroll-insurance.json'
import dependentsData from './data/employee-payroll-dependents.json'
import statutoryData from './data/employee-payroll-statutory.json'
import exitFFData from './data/employee-payroll-exit-ff.json'
import settingsHelpData from './data/employee-payroll-settings-help.json'
import bankKYCData from './data/employee-payroll-bank-kyc.json'
import hrDashboardData from './data/hr-dashboard.json'
import payrollAdminData from './data/payroll-admin.json'

const MOCK_APP_STATE_KEY = 'hrms-mock-app-state'
const PERSONAL_FORM_FIELDS = ['firstName', 'middleName', 'lastName', 'email', 'phone', 'dateOfBirth', 'gender']
const ADDRESS_FORM_FIELDS = ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country']
const ADDRESS_VIEWS = ['candidate-onboarding', 'candidate-onboarding-step2']

const clone = (value) => JSON.parse(JSON.stringify(value))

function getAgeFromDateOfBirth(dateOfBirth) {
  if (!dateOfBirth) return ''

  const parsedDate = new Date(dateOfBirth)
  if (Number.isNaN(parsedDate.getTime())) return ''

  const today = new Date()
  let age = today.getFullYear() - parsedDate.getFullYear()
  const monthDiff = today.getMonth() - parsedDate.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsedDate.getDate())) {
    age -= 1
  }

  return age >= 0 ? String(age) : ''
}

function withDerivedCandidateFields(formValues = {}) {
  const nextValues = { ...formValues }

  if (!nextValues.age && nextValues.dateOfBirth) {
    nextValues.age = getAgeFromDateOfBirth(nextValues.dateOfBirth)
  }

  return nextValues
}

function clearPersonalFields(formValues = {}) {
  const nextValues = { ...formValues }
  PERSONAL_FORM_FIELDS.forEach((field) => {
    if (field in nextValues) {
      nextValues[field] = ''
    }
  })
  return nextValues
}

function clearAddressFields(formValues = {}) {
  const nextValues = { ...formValues }
  ADDRESS_FORM_FIELDS.forEach((field) => {
    if (field in nextValues) {
      nextValues[field] = ''
    }
  })
  return nextValues
}

function sanitizeCandidateAddressState(candidateState = {}) {
  const nextCandidateState = { ...candidateState }

  if (nextCandidateState.initialForm) {
    nextCandidateState.initialForm = clearAddressFields(clearPersonalFields(nextCandidateState.initialForm))
  }

  if (nextCandidateState.formsByView) {
    nextCandidateState.formsByView = { ...nextCandidateState.formsByView }
    if (nextCandidateState.formsByView['candidate-onboarding']) {
      nextCandidateState.formsByView['candidate-onboarding'] = clearPersonalFields(
        nextCandidateState.formsByView['candidate-onboarding'],
      )
    }
    ADDRESS_VIEWS.forEach((view) => {
      if (nextCandidateState.formsByView[view]) {
        nextCandidateState.formsByView[view] = clearAddressFields(nextCandidateState.formsByView[view])
      }
    })
  }

  return nextCandidateState
}

const defaultState = {
  candidate: {
    ...clone(candidateFlowData.onboarding),
    dashboard: clone(candidateDashboardData),
    offerReview: clone(candidateOfferReviewData),
  },
  employee: {
    dashboard: clone(employeeDashboardData),
    personalInfo: clone(employeePersonalInfoData),
    employmentInfo: clone(employeeEmploymentInfoData),
    attendance: clone(attendanceData),
    attendanceDetail: clone(employeeAttendanceData),
    leave: clone(leaveManagementData),
    timeSheet: clone(timeSheetData),
    payroll: clone(employeePayrollPortalData),
    payrollDashboard: clone(payrollDashboardData),
    payslips: clone(payslipsData),
    earnings: clone(earningsData),
    loans: clone(loansData),
    taxForm: clone(taxFormData),
    itDeclaration: clone(itDeclarationData),
    reimbursements: clone(reimbursementsData),
    insurance: clone(insuranceData),
    dependents: clone(dependentsData),
    statutory: clone(statutoryData),
    exitFF: clone(exitFFData),
    settings: clone(settingsHelpData),
    bankKYC: clone(bankKYCData),
  },
  hr: {
    dashboard: clone(hrDashboardData),
  },
  admin: {
    payroll: clone(payrollAdminData),
  },
  ui: {
    savedAt: null,
    selectedPayslipMonth: null,
    selectedLeaveRequest: null,
  },
}

export function getDefaultMockAppState() {
  return clone(defaultState)
}

export function loadMockAppState() {
  if (typeof window === 'undefined') return getDefaultMockAppState()

  try {
    const raw = window.localStorage.getItem(MOCK_APP_STATE_KEY)
    if (!raw) return getDefaultMockAppState()
    const saved = JSON.parse(raw)
    const defaults = getDefaultMockAppState()
    const savedEmployee = saved.employee || {}
    const nextState = {
      ...defaults,
      ...saved,
      candidate: sanitizeCandidateAddressState({
        ...defaults.candidate,
      }),
      employee: {
        ...defaults.employee,
        ...savedEmployee,
        attendanceDetail: {
          ...defaults.employee.attendanceDetail,
          ...(savedEmployee.attendanceDetail || {}),
          employee: {
            ...defaults.employee.attendanceDetail.employee,
            ...((savedEmployee.attendanceDetail || {}).employee || {}),
          },
          header: {
            ...defaults.employee.attendanceDetail.header,
            ...((savedEmployee.attendanceDetail || {}).header || {}),
          },
          summary: {
            ...defaults.employee.attendanceDetail.summary,
            ...((savedEmployee.attendanceDetail || {}).summary || {}),
          },
          summaryCards:
            Array.isArray((savedEmployee.attendanceDetail || {}).summaryCards) &&
            (savedEmployee.attendanceDetail || {}).summaryCards.length > 0
              ? (savedEmployee.attendanceDetail || {}).summaryCards
              : defaults.employee.attendanceDetail.summaryCards,
          calendarWeekdays:
            Array.isArray((savedEmployee.attendanceDetail || {}).calendarWeekdays) &&
            (savedEmployee.attendanceDetail || {}).calendarWeekdays.length > 0
              ? (savedEmployee.attendanceDetail || {}).calendarWeekdays
              : defaults.employee.attendanceDetail.calendarWeekdays,
          calendarDays:
            Array.isArray((savedEmployee.attendanceDetail || {}).calendarDays) &&
            (savedEmployee.attendanceDetail || {}).calendarDays.length > 0
              ? (savedEmployee.attendanceDetail || {}).calendarDays
              : defaults.employee.attendanceDetail.calendarDays,
          dayDetailFields:
            Array.isArray((savedEmployee.attendanceDetail || {}).dayDetailFields) &&
            (savedEmployee.attendanceDetail || {}).dayDetailFields.length > 0
              ? (savedEmployee.attendanceDetail || {}).dayDetailFields
              : defaults.employee.attendanceDetail.dayDetailFields,
          attendanceLogColumns:
            Array.isArray((savedEmployee.attendanceDetail || {}).attendanceLogColumns) &&
            (savedEmployee.attendanceDetail || {}).attendanceLogColumns.length > 0
              ? (savedEmployee.attendanceDetail || {}).attendanceLogColumns
              : defaults.employee.attendanceDetail.attendanceLogColumns,
          attendanceLogActions:
            Array.isArray((savedEmployee.attendanceDetail || {}).attendanceLogActions) &&
            (savedEmployee.attendanceDetail || {}).attendanceLogActions.length > 0
              ? (savedEmployee.attendanceDetail || {}).attendanceLogActions
              : defaults.employee.attendanceDetail.attendanceLogActions,
          attendance:
            Array.isArray((savedEmployee.attendanceDetail || {}).attendance) &&
            (savedEmployee.attendanceDetail || {}).attendance.length > 0
              ? (savedEmployee.attendanceDetail || {}).attendance
              : defaults.employee.attendanceDetail.attendance,
          markAttendanceToday: {
            ...defaults.employee.attendanceDetail.markAttendanceToday,
            ...((savedEmployee.attendanceDetail || {}).markAttendanceToday || {}),
          },
        },
        leave: {
          ...defaults.employee.leave,
          ...(savedEmployee.leave || {}),
          viewConfig: {
            ...defaults.employee.leave.viewConfig,
            ...((savedEmployee.leave || {}).viewConfig || {}),
            leaveCalendar: {
              ...defaults.employee.leave.viewConfig.leaveCalendar,
              ...((((savedEmployee.leave || {}).viewConfig || {}).leaveCalendar) || {}),
              legend: defaults.employee.leave.viewConfig.leaveCalendar.legend,
              summary: defaults.employee.leave.viewConfig.leaveCalendar.summary,
              miniCalendars: defaults.employee.leave.viewConfig.leaveCalendar.miniCalendars,
              teamMembers: defaults.employee.leave.viewConfig.leaveCalendar.teamMembers,
              calendarDays: defaults.employee.leave.viewConfig.leaveCalendar.calendarDays,
            },
            leaveBalanceBreakdown: {
              ...defaults.employee.leave.viewConfig.leaveBalanceBreakdown,
              ...((((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown) || {}),
              summaryCards:
                Array.isArray((((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).summaryCards) &&
                (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).summaryCards.length > 0
                  ? (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).summaryCards
                  : defaults.employee.leave.viewConfig.leaveBalanceBreakdown.summaryCards,
              rows:
                Array.isArray((((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).rows) &&
                (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).rows.length > 0
                  ? (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).rows
                  : defaults.employee.leave.viewConfig.leaveBalanceBreakdown.rows,
              notes:
                Array.isArray((((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).notes) &&
                (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).notes.length > 0
                  ? (((savedEmployee.leave || {}).viewConfig || {}).leaveBalanceBreakdown || {}).notes
                  : defaults.employee.leave.viewConfig.leaveBalanceBreakdown.notes,
            },
            sideLabels: {
              ...defaults.employee.leave.viewConfig.sideLabels,
              ...(((savedEmployee.leave || {}).viewConfig || {}).sideLabels || {}),
            },
            applyForm: {
              ...defaults.employee.leave.viewConfig.applyForm,
              ...(((savedEmployee.leave || {}).viewConfig || {}).applyForm || {}),
              defaults: {
                ...defaults.employee.leave.viewConfig.applyForm.defaults,
                ...((((savedEmployee.leave || {}).viewConfig || {}).applyForm || {}).defaults || {}),
              },
            },
          },
        },
      },
    }
    window.localStorage.setItem(MOCK_APP_STATE_KEY, JSON.stringify(nextState))
    return nextState
  } catch {
    return getDefaultMockAppState()
  }
}

export function saveMockAppState(state) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(MOCK_APP_STATE_KEY, JSON.stringify(state))
}

// Form State Management
export function mergeViewFormState(state, view, formPatch) {
  const nextFormPatch = withDerivedCandidateFields(formPatch)

  return {
    ...state,
    candidate: {
      ...state.candidate,
      formsByView: {
        ...(state.candidate.formsByView || {}),
        [view]: {
          ...((state.candidate.formsByView || {})[view] || {}),
          ...nextFormPatch,
        },
      },
      initialForm: {
        ...state.candidate.initialForm,
        ...nextFormPatch,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

export function mergeEmployeeFormState(state, section, formPatch) {
  return {
    ...state,
    employee: {
      ...state.employee,
      [section]: {
        ...state.employee[section],
        ...formPatch,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

export { MOCK_APP_STATE_KEY }

// Candidate Actions
export function setCandidateBackgroundCheckAction(state, action) {
  const lettersCount =
    action === 'upload'
      ? Math.max(3, state.candidate.documents.employmentLetters.count || 0)
      : state.candidate.documents.employmentLetters.count || 0

  return {
    ...state,
    candidate: {
      ...state.candidate,
      documents: {
        ...state.candidate.documents,
        employmentLetters: {
          count: lettersCount,
          status: action === 'upload' ? 'uploaded' : state.candidate.documents.employmentLetters.status,
        },
      },
      offerStatus: {
        ...state.candidate.offerStatus,
        backgroundCheck: {
          ...state.candidate.offerStatus.backgroundCheck,
          progress: action === 'upload' ? 100 : state.candidate.offerStatus.backgroundCheck.progress,
          employmentHistory: action === 'upload' ? 'cleared' : state.candidate.offerStatus.backgroundCheck.employmentHistory,
          dueLabel: action === 'upload' ? 'Completed' : state.candidate.offerStatus.backgroundCheck.dueLabel,
        },
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

export function setCandidateOfferDecision(state, decision) {
  const normalizedDecision = decision === 'accept' ? 'accepted' : decision === 'reject' ? 'rejected' : 'pending'
  return {
    ...state,
    candidate: {
      ...state.candidate,
      offerStatus: {
        ...state.candidate.offerStatus,
        status: normalizedDecision,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Employee Attendance Actions
export function markAttendance(state) {
  const currentPresent = state.employee.attendance.summary.present || 0
  const totalDays = state.employee.attendance.summary.totalDays || 0
  const updatedPresent = Math.min(totalDays || currentPresent + 1, currentPresent + 1)
  const updatedPercentage = totalDays ? Math.round((updatedPresent / totalDays) * 100) : 0
  const filteredRecentAttendance = (state.employee.attendance.recentAttendance || []).filter(
    (entry) => entry.date !== 'Today',
  )

  return {
    ...state,
    employee: {
      ...state.employee,
      attendance: {
        ...state.employee.attendance,
        summary: {
          ...state.employee.attendance.summary,
          present: updatedPresent,
          attendancePercentage: updatedPercentage,
        },
        recentAttendance: [
          {
            date: 'Today',
            day: 'Today',
            checkIn: '09:00 AM',
            checkOut: '--',
            duration: 'In Progress',
            status: 'Present',
            location: '-',
            remarks: '-',
          },
          ...filteredRecentAttendance,
        ].slice(0, 5),
      },
      dashboard: {
        ...state.employee.dashboard,
        metrics: state.employee.dashboard.metrics.map((metric) =>
          metric.label === 'Attendance'
            ? { ...metric, value: `${updatedPercentage}%` }
            : metric,
        ),
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Employee Leave Actions
export function applyLeaveRequest(state, leaveData = {}) {
  const leaveType = leaveData.type || 'Casual Leave'
  const balance = state.employee.leave.leaveBalance.find(l => l.leaveType === leaveType)
  const newBalance = balance ? Math.max(0, balance.balance - (leaveData.days || 1)) : 0

  const newLeaveRequest = {
    id: Math.max(...state.employee.leave.leaveRequests.map(r => r.id || 0), 0) + 1,
    type: leaveType,
    fromDate: leaveData.fromDate || 'Pending',
    toDate: leaveData.toDate || 'Pending',
    days: leaveData.days || 1,
    status: 'Pending',
    reason: leaveData.reason || 'Personal work',
  }

  return {
    ...state,
    employee: {
      ...state.employee,
      leave: {
        ...state.employee.leave,
        leaveBalance: state.employee.leave.leaveBalance.map(l =>
          l.leaveType === leaveType ? { ...l, balance: newBalance, used: (l.used || 0) + (leaveData.days || 1) } : l,
        ),
        leaveRequests: [newLeaveRequest, ...state.employee.leave.leaveRequests],
      },
      dashboard: {
        ...state.employee.dashboard,
        metrics: state.employee.dashboard.metrics.map((metric) =>
          metric.label === 'Pending Approvals'
            ? { ...metric, value: String(Number.parseInt(metric.value, 10) + 1) }
            : metric,
        ),
        recentActivities: [
          {
            activity: 'Leave Applied',
            details: `${leaveData.days || 1} day(s) of ${leaveType}`,
            date: 'Today',
            icon: 'calendar',
          },
          ...(state.employee.dashboard.recentActivities || []),
        ].slice(0, 5),
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

export function approveLeaveRequest(state, requestId) {
  return {
    ...state,
    employee: {
      ...state.employee,
      leave: {
        ...state.employee.leave,
        leaveRequests: state.employee.leave.leaveRequests.map(r =>
          r.id === requestId ? { ...r, status: 'Approved' } : r,
        ),
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

export function rejectLeaveRequest(state, requestId) {
  return {
    ...state,
    employee: {
      ...state.employee,
      leave: {
        ...state.employee.leave,
        leaveRequests: state.employee.leave.leaveRequests.map(r =>
          r.id === requestId ? { ...r, status: 'Rejected' } : r,
        ),
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Payroll Actions
export function downloadPayslip(state, month) {
  // Simulate downloading - just log the action
  return {
    ...state,
    ui: {
      ...state.ui,
      selectedPayslipMonth: month,
      savedAt: new Date().toISOString(),
    },
  }
}

export function downloadForm16(state) {
  // Simulate downloading Form 16
  return {
    ...state,
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Reimbursement Actions
export function claimReimbursement(state, claimData = {}) {
  return {
    ...state,
    employee: {
      ...state.employee,
      payroll: {
        ...state.employee.payroll,
        announcements: [
          {
            title: 'Reimbursement Claim Submitted',
            message: `Your claim for ${claimData.amount || 'amount'} has been submitted`,
            type: 'success',
            icon: 'success',
          },
          ...(state.employee.payroll.announcements || []),
        ].slice(0, 5),
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Personal Info Actions
export function updatePersonalInfo(state, infoPatch) {
  return {
    ...state,
    employee: {
      ...state.employee,
      personalInfo: {
        ...state.employee.personalInfo,
        ...infoPatch,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

// Employment Info Actions
export function updateEmploymentInfo(state, infoPatch) {
  return {
    ...state,
    employee: {
      ...state.employee,
      employmentInfo: {
        ...state.employee.employmentInfo,
        ...infoPatch,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}

function formatDisplayDate(dateValue) {
  if (!dateValue) return ''
  const parsedDate = new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return dateValue
  return parsedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getPeriodLabel(dateValue) {
  const parsedDate = new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return 'Current Period'
  const year = parsedDate.getFullYear()
  const month = parsedDate.toLocaleString('en-US', { month: 'short' })
  const day = parsedDate.getDate()
  const periodStart = day <= 15 ? 1 : 16
  const periodEnd = day <= 15 ? 15 : new Date(year, parsedDate.getMonth() + 1, 0).getDate()
  return `${month} ${periodStart} - ${periodEnd}, ${year}`
}

function getPeriodDays(periodLabel) {
  const match = periodLabel.match(/(\d+)\s*-\s*(\d+)/)
  if (!match) return '1 day'
  const total = Math.max(1, Number(match[2]) - Number(match[1]) + 1)
  return `${total} ${total === 1 ? 'day' : 'days'}`
}

function parseHoursToMinutes(value) {
  const match = String(value || '').match(/(\d+)h\s*(\d+)m/i)
  if (!match) return 0
  return Number(match[1]) * 60 + Number(match[2])
}

function formatMinutesToHours(totalMinutes) {
  const safeMinutes = Math.max(0, totalMinutes)
  const hours = Math.floor(safeMinutes / 60)
  const minutes = safeMinutes % 60
  return `${hours}h ${String(minutes).padStart(2, '0')}m`
}

export function addTimeSheetEntry(state, entryData = {}) {
  const existingTimeSheet = state.employee.timeSheet || {}
  const existingEntries = Array.isArray(existingTimeSheet.savedEntries) ? existingTimeSheet.savedEntries : []
  const nextDate = String(entryData.date || '')
  const nextTask = String(entryData.task || '')
  const nextHours = String(entryData.hours || '')
  const nextType = String(entryData.type || '')
  const nextDescription = String(entryData.description || '').trim()
  const submittedOn = formatDisplayDate(nextDate)
  const period = getPeriodLabel(nextDate)
  const periodDays = getPeriodDays(period)
  const nextEntry = {
    id: `timesheet-${Date.now()}`,
    date: nextDate,
    task: nextTask,
    hours: nextHours,
    type: nextType,
    description: nextDescription,
    submittedOn,
    period,
  }

  const updatedEntries = [nextEntry, ...existingEntries]
  const periodEntries = updatedEntries.filter((entry) => entry.period === period)
  const periodMinutes = periodEntries.reduce((sum, entry) => sum + parseHoursToMinutes(entry.hours), 0)
  const overtimeMinutes = periodEntries
    .filter((entry) => entry.type === 'Overtime')
    .reduce((sum, entry) => sum + parseHoursToMinutes(entry.hours), 0)
  const workedDays = new Set(periodEntries.map((entry) => entry.date).filter(Boolean)).size

  const historyRows = [
    {
      period,
      days: periodDays,
      submittedOn,
      hours: formatMinutesToHours(periodMinutes),
      status: 'Entry Saved',
      action: 'View',
    },
    ...((existingTimeSheet.history?.rows || []).filter((row) => row.period !== period)),
  ].slice(0, 6)

  const activityItems = (existingTimeSheet.activityCard?.items || []).map((item) => {
    if (item.label === 'Last Submission') return { ...item, value: submittedOn }
    if (item.label === 'Period') return { ...item, value: period }
    if (item.label === 'Status') return { ...item, value: 'Entry Saved', tone: 'success' }
    return item
  })

  const stats = (existingTimeSheet.stats || []).map((card) => {
    if (card.label === 'Total Hours') return { ...card, value: formatMinutesToHours(periodMinutes) }
    if (card.label === 'Overtime Hours') return { ...card, value: formatMinutesToHours(overtimeMinutes) }
    if (card.label === 'Worked Days') return { ...card, value: `${workedDays} ${workedDays === 1 ? 'Day' : 'Days'}` }
    return card
  })

  return {
    ...state,
    employee: {
      ...state.employee,
      timeSheet: {
        ...existingTimeSheet,
        savedEntries: updatedEntries,
        activityCard: {
          ...existingTimeSheet.activityCard,
          items: activityItems,
        },
        history: {
          ...existingTimeSheet.history,
          rows: historyRows,
        },
        stats,
      },
    },
    ui: {
      ...state.ui,
      savedAt: new Date().toISOString(),
    },
  }
}
