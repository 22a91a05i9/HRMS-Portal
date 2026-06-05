# HRMS Portal - API Integration Setup Guide

## Overview
This guide explains how the mock JSON API structure works and how to integrate it into your React components.

## Folder Structure

```
src/
├── api/
│   ├── services.js        # API service functions
│   └── config.js          # API configuration & endpoints
├── data/
│   ├── employee-dashboard.json
│   ├── personal-info.json
│   ├── employment-info.json
│   ├── payroll-dashboard.json
│   ├── employee-payroll-portal.json
│   ├── attendance-data.json
│   └── leave-management.json
├── App.jsx
└── App.css
```

## How It Works

### Step 1: Import API Service in Your Component

```javascript
import { fetchEmployeeDashboardData } from './api/services';
```

### Step 2: Use React Hooks to Fetch Data

```javascript
import { useState, useEffect } from 'react';
import { fetchEmployeeDashboardData } from './api/services';

function EmployeeDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchEmployeeDashboardData();
        setDashboardData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  // Use dashboardData in your JSX
  return (
    <div>
      <h1>{dashboardData.welcomeMessage.greeting}</h1>
      {/* Display data */}
    </div>
  );
}
```

## Available API Functions

### Employee APIs
- `fetchEmployeeDashboardData()` - Get employee dashboard data
- `fetchPersonalInfo()` - Get personal information
- `fetchEmploymentInfo()` - Get employment details
- `fetchPayrollDashboard()` - Get payroll admin dashboard data
- `fetchEmployeePayrollPortal()` - Get employee payroll portal data
- `fetchAttendanceData()` - Get attendance records
- `fetchLeaveManagement()` - Get leave balance and requests

## JSON Data Structure

Each JSON file contains data specific to one screen. For example:

### employee-dashboard.json
```json
{
  "employee": {
    "name": "Sanjana",
    "role": "Data Analyst"
  },
  "welcomeMessage": {
    "greeting": "Welcome back, Sanjana",
    "subtitle": "Here's what's happening today."
  },
  "metrics": [...]
}
```

## How to Modify Data

Simply edit the corresponding JSON file in `/src/data/` folder. Changes will reflect immediately when you reload the app.

## Swapping to Real Backend API

When your backend is ready, follow these steps:

### Step 1: Update services.js

Replace the mock API calls with real API calls:

```javascript
// Before (Mock)
export const fetchEmployeeDashboardData = async () => {
  const data = await import('../data/employee-dashboard.json');
  return mockApiCall(data.default);
};

// After (Real API)
export const fetchEmployeeDashboardData = async () => {
  const response = await fetch(`${process.env.VITE_API_URL}/api/dashboard/employee`);
  if (!response.ok) throw new Error('Failed to fetch dashboard data');
  return response.json();
};
```

### Step 2: Using Axios (Optional but Recommended)

Install axios:
```bash
npm install axios
```

Then update services.js:
```javascript
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from './config';

export const fetchEmployeeDashboardData = async () => {
  const response = await axios.get(
    `${API_BASE_URL}${API_ENDPOINTS.EMPLOYEE_DASHBOARD}`
  );
  return response.data;
};
```

### Step 3: Add Error Handling

The component code already includes basic error handling. Enhance it as needed:

```javascript
const handleError = (error) => {
  if (error.response?.status === 401) {
    // Redirect to login
  } else if (error.response?.status === 403) {
    // Show forbidden error
  } else {
    // Show generic error
  }
};
```

## Adding New API Endpoints

### Step 1: Create JSON Data File

Create a new file in `/src/data/` with your data structure.

### Step 2: Add Endpoint to config.js

```javascript
export const API_ENDPOINTS = {
  // ... existing endpoints
  NEW_ENDPOINT: '/api/new-endpoint',
};
```

### Step 3: Create Service Function

Add to `/src/api/services.js`:

```javascript
export const fetchNewData = async () => {
  const data = await import('../data/new-data.json');
  return mockApiCall(data.default);
};
```

### Step 4: Use in Component

```javascript
import { fetchNewData } from './api/services';

useEffect(() => {
  const loadData = async () => {
    const data = await fetchNewData();
    setData(data);
  };
  loadData();
}, []);
```

## Environment Variables

Update `.env` file:

```
VITE_API_URL=http://localhost:3000
```

When backend is ready:
```
VITE_API_URL=https://api.yourserver.com
```

## Best Practices

1. **Always use the service layer** - Never import JSON directly in components
2. **Separate concerns** - Keep API logic separate from UI logic
3. **Error handling** - Always handle errors in your components
4. **Loading states** - Show loading indicators while fetching data
5. **Cache when needed** - Consider caching frequently accessed data

## Migration Checklist

When migrating from JSON to real API:

- [ ] Update all service functions in `/src/api/services.js`
- [ ] Test each endpoint thoroughly
- [ ] Implement proper error handling
- [ ] Update environment variables
- [ ] Remove JSON files from `/src/data/` (optional)
- [ ] Test entire application flow

## Support

If you have questions about integrating a new screen or endpoint, follow the same pattern shown here. The structure is scalable and designed to be flexible.

---

**Note**: The current setup uses dynamic imports (`import()`) for JSON files. This allows them to be bundled efficiently and swapped out easily when migrating to a real API.
