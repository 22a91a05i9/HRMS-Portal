# API Integration Checklist & Quick Reference

## Created Files Structure

```
src/
├── api/
│   ├── services.js                 ✅ API service functions
│   ├── config.js                   ✅ API configuration & endpoints
│   └── INTEGRATION_EXAMPLE.jsx     ✅ Example component showing how to integrate
├── data/
│   ├── employee-dashboard.json     ✅ Dashboard data
│   ├── personal-info.json          ✅ Personal info data
│   ├── employment-info.json        ✅ Employment details data
│   ├── payroll-dashboard.json      ✅ Payroll admin dashboard data
│   ├── employee-payroll-portal.json ✅ Employee payroll data
│   ├── attendance-data.json        ✅ Attendance records
│   └── leave-management.json       ✅ Leave data
├── App.jsx                         (To be refactored)
├── App.css
├── main.jsx
└── index.css
```

## Quick Start: 3 Steps to Use

### 1️⃣ Import Service Function
```javascript
import { fetchEmployeeDashboardData } from './api/services';
```

### 2️⃣ Use useEffect to Load Data
```javascript
useEffect(() => {
  const load = async () => {
    try {
      const data = await fetchEmployeeDashboardData();
      setData(data);
    } catch (err) {
      setError(err.message);
    }
  };
  load();
}, []);
```

### 3️⃣ Use Data in JSX
```javascript
<h1>{data.welcomeMessage.greeting}</h1>
```

---

## Screens to Refactor (Priority Order)

### HIGH PRIORITY - Most Used Pages
- [ ] Employee Dashboard (`employee-dashboard`)
  - Service: `fetchEmployeeDashboardData()`
  - JSON: `employee-dashboard.json`

- [ ] Personal Info (`employee-profile`)
  - Service: `fetchPersonalInfo()`
  - JSON: `personal-info.json`

- [ ] Leave Management
  - Service: `fetchLeaveManagement()`
  - JSON: `leave-management.json`

### MEDIUM PRIORITY - Core Features
- [ ] Employment Info
  - Service: `fetchEmploymentInfo()`
  - JSON: `employment-info.json`

- [ ] Payroll Dashboard
  - Service: `fetchPayrollDashboard()`
  - JSON: `payroll-dashboard.json`

- [ ] Employee Payroll Portal
  - Service: `fetchEmployeePayrollPortal()`
  - JSON: `employee-payroll-portal.json`

### LOWER PRIORITY - Can Be Done Later
- [ ] Attendance
  - Service: `fetchAttendanceData()`
  - JSON: `attendance-data.json`

---

## Quick Service Functions Reference

| Screen | Function | JSON File |
|--------|----------|-----------|
| Dashboard | `fetchEmployeeDashboardData()` | `employee-dashboard.json` |
| Personal Info | `fetchPersonalInfo()` | `personal-info.json` |
| Employment Info | `fetchEmploymentInfo()` | `employment-info.json` |
| Attendance | `fetchAttendanceData()` | `attendance-data.json` |
| Leave | `fetchLeaveManagement()` | `leave-management.json` |
| Payroll Admin | `fetchPayrollDashboard()` | `payroll-dashboard.json` |
| Payroll Employee | `fetchEmployeePayrollPortal()` | `employee-payroll-portal.json` |

---

## How to Create Additional API Functions

### For a New Screen:

1. **Create JSON file** in `src/data/`:
```json
// src/data/new-screen-data.json
{
  "field1": "value1",
  "field2": ["value2", "value3"]
}
```

2. **Add to services.js**:
```javascript
export const fetchNewScreenData = async () => {
  const data = await import('../data/new-screen-data.json');
  return mockApiCall(data.default);
};
```

3. **Add endpoint to config.js** (optional):
```javascript
NEW_SCREEN: '/api/new-screen',
```

4. **Use in Component**:
```javascript
import { fetchNewScreenData } from './api/services';
// ... use as shown in INTEGRATION_EXAMPLE.jsx
```

---

## Environment Setup

### .env File
```
VITE_API_URL=http://localhost:3000
VITE_API_TIMEOUT=30000
```

### For Production (Swap JSON to Real API)
```
VITE_API_URL=https://api.yourserver.com
```

---

## Migration from JSON to Real Backend API

### When Backend is Ready:

1. **Update services.js** - Replace mock calls with real API calls
2. **Install axios** (recommended):
   ```bash
   npm install axios
   ```
3. **Update services**:
   ```javascript
   import axios from 'axios';
   
   export const fetchEmployeeDashboardData = async () => {
     const response = await axios.get(
       `${process.env.VITE_API_URL}/api/dashboard/employee`
     );
     return response.data;
   };
   ```

4. **No component changes needed** ✅ - All components continue to work!

---

## API Response Format Best Practices

### Keep responses flat and organized:
```json
❌ DON'T (Deeply nested):
{
  "response": {
    "data": {
      "user": {
        "profile": {
          "name": "John"
        }
      }
    }
  }
}

✅ DO (Organized by logical groups):
{
  "user": {
    "name": "John",
    "email": "john@example.com"
  },
  "profile": {
    "avatar": "url",
    "bio": "text"
  }
}
```

---

## Error Handling Pattern

```javascript
useEffect(() => {
  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchData();
      setData(data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || 'Failed to load data');
      // Optionally: Show toast/notification to user
    } finally {
      setLoading(false);
    }
  };
  loadData();
}, []);
```

---

## Testing Tips

1. **Check Network Tab** - See JSON files being loaded
2. **Check Console** - Watch for any errors
3. **Modify JSON** - Change data and refresh to verify it updates
4. **Simulate Delays** - Change timeout in `mockApiCall()` to test loading states

---

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Data not loading | Check if JSON file path is correct |
| Import error | Ensure .json file has proper extension |
| Stale data | Ensure useEffect dependencies are correct |
| Component not updating | Check if state is being set properly |

---

## Next Steps

1. ✅ **Folder structure created** - Ready to use
2. ⏭️ **Start with Dashboard** - Test the integration pattern
3. ⏭️ **Refactor other screens** - One by one
4. ⏭️ **Modify JSON data** - For your specific needs
5. ⏭️ **When backend ready** - Swap services.js functions

---

## Support Files Location

- **API Guide**: `/API_SETUP_GUIDE.md`
- **Example Component**: `/src/api/INTEGRATION_EXAMPLE.jsx`
- **Service Functions**: `/src/api/services.js`
- **Config**: `/src/api/config.js`
- **Sample Data**: `/src/data/` (all .json files)

