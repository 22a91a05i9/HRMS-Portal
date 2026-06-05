// API Service Layer
// This service fetches mock JSON data now
// When backend is ready, replace these functions with actual API calls

// Helper function to simulate API calls
const mockApiCall = async (data) => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), 300); // Simulate network delay
  });
};

// Employee Dashboard API
export const fetchEmployeeDashboardData = async () => {
  const data = await import('../data/employee-dashboard.json');
  return mockApiCall(data.default);
};

// Personal Info API
export const fetchPersonalInfo = async () => {
  const data = await import('../data/personal-info.json');
  return mockApiCall(data.default);
};

// Employment Info API
export const fetchEmploymentInfo = async () => {
  const data = await import('../data/employment-info.json');
  return mockApiCall(data.default);
};

// Payroll Dashboard API
export const fetchPayrollDashboard = async () => {
  const data = await import('../data/payroll-dashboard.json');
  return mockApiCall(data.default);
};

// Employee Payroll Portal API
export const fetchEmployeePayrollPortal = async () => {
  const data = await import('../data/employee-payroll-portal.json');
  return mockApiCall(data.default);
};

// Attendance Data API
export const fetchAttendanceData = async () => {
  const data = await import('../data/attendance-data.json');
  return mockApiCall(data.default);
};

// Leave Management API
export const fetchLeaveManagement = async () => {
  const data = await import('../data/leave-management.json');
  return mockApiCall(data.default);
};

// ============================================
// TEMPLATE FOR REPLACING WITH REAL API CALLS
// ============================================
// When your backend is ready, replace functions like this:
//
// export const fetchEmployeeDashboardData = async () => {
//   const response = await fetch(`${process.env.VITE_API_URL}/api/dashboard/employee`);
//   if (!response.ok) throw new Error('Failed to fetch dashboard data');
//   return response.json();
// };
//
// OR using axios:
//
// import axios from 'axios';
// export const fetchEmployeeDashboardData = async () => {
//   const response = await axios.get(`${process.env.VITE_API_URL}/api/dashboard/employee`);
//   return response.data;
// };
