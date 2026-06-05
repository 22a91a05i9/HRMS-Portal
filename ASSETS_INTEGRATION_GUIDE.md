# Assets Management Integration Guide

## Overview
The Assets Management module should work similarly to the Payroll Portal with a sidebar navigation and main content area. It will display asset inventory, recent activity, and upcoming returns.

## Files Created

### 1. Data File
- **Location**: `/src/data/assets-management.json`
- **Contains**:
  - Metrics (Total, In-Use, Stock, Action Required)
  - Asset Inventory list with columns: Asset Name, Type, Assigned To, Status, Date, Action
  - Recent Activity log
  - Upcoming Returns
  - Asset Policies information

### 2. API Service
- **Function**: `fetchAssetsManagement()`
- **Location**: `/src/api/services.js`
- **Usage**: Call this function to fetch all assets data

## Page Structure

The Assets Management page should have:

```
┌─────────────────────────────────────────────────┐
│  SIDEBAR                │  MAIN CONTENT         │
├─────────────────────────┼──────────────────────┤
│ - Dashboard             │ Search Bar            │
│ - Assets (Active)       │ ─────────────────    │
│ - Reports              │ Metrics Cards:        │
│ - Settings             │ [120] [85] [25] [10] │
│                         │ ─────────────────    │
│ [Logout / Exit]         │ Asset Inventory      │
│                         │ [Table with data]    │
│                         │ ─────────────────    │
│                         │ [Pagination]         │
├─────────────────────────┼──────────────────────┤
│                         │ Recent Activity      │
│                         │ Upcoming Returns     │
│                         │ Asset Policies       │
└─────────────────────────┴──────────────────────┘
```

## How to Integrate into App.jsx

### Step 1: Add Navigation Option
Add to sidebar navigation structure (similar to payroll portal):

```javascript
{
  title: 'Employee',
  items: [
    { label: 'Assets', view: 'employee-assets', icon: 'assets' }
  ]
}
```

### Step 2: Create Component Function
Create a function in App.jsx to render the Assets page:

```javascript
function _assetsManagementPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const assetsData = await fetchAssetsManagement();
        setData(assetsData);
      } catch (err) {
        console.error('Error fetching assets:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <div>Loading assets...</div>;
  if (!data) return <div>No data available</div>;

  return (
    <div className="employee-page">
      <div className="payroll-portal-shell">
        {_assetsSidebar('employee-assets')}
        <main className="payroll-portal-main">
          {/* Header */}
          <div className="payroll-portal-toolbar">
            {/* Search bar and actions */}
          </div>

          {/* Metrics Cards */}
          <div className="assets-metrics">
            {data.assets.metrics.map(metric => (
              <div key={metric.label} className="metric-card">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="assets-tabs">
            <button className="active">Asset Dashboard</button>
            <button>Assign Asset</button>
            <button>Asset Tracking</button>
            <button>Returns</button>
          </div>

          {/* Asset Inventory Table */}
          <div className="asset-inventory-card">
            <table>
              <thead>
                <tr>
                  <th>Asset Name</th>
                  <th>Asset Type</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Assigned Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.assetInventory.map(asset => (
                  <tr key={asset.id}>
                    <td>{asset.name}</td>
                    <td>{asset.type}</td>
                    <td>{asset.assignedTo}</td>
                    <td><span className={`status ${asset.status.toLowerCase()}`}>{asset.status}</span></td>
                    <td>{asset.assignedDate}</td>
                    <td><button>{asset.action}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recent Activity & Upcoming Returns */}
          <div className="assets-layout">
            <div className="recent-activity-card">
              {data.recentActivity.map((activity, idx) => (
                <div key={idx} className="activity-item">
                  <strong>{activity.activity}</strong>
                  <small>{activity.date}</small>
                </div>
              ))}
            </div>

            <div className="upcoming-returns-card">
              {data.upcomingReturns.map((item, idx) => (
                <div key={idx} className="return-item">
                  <strong>{item.asset}</strong>
                  <span>{item.daysLeft}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Asset Policies */}
          <div className="asset-policies-card">
            <strong>{data.assetPolicies.title}</strong>
            <p>{data.assetPolicies.description}</p>
            <button>{data.assetPolicies.link}</button>
          </div>
        </main>
      </div>
    </div>
  );
}
```

### Step 3: Add Sidebar Function
Create sidebar for assets (similar to payroll portal):

```javascript
function _assetsSidebar(activeView) {
  const navSections = [
    ['Main', [['Dashboard', 'chart', 'employee-assets']]],
    ['Assets', [
      ['Assign Asset', 'user-plus', 'employee-assets-assign'],
      ['Asset Tracking', 'map', 'employee-assets-tracking'],
      ['Returns', 'rotate-ccw', 'employee-assets-returns']
    ]],
    ['Reports', [
      ['Asset Reports', 'bar-chart-2', 'employee-assets-reports']
    ]]
  ];

  return (
    <aside className="payroll-portal-sidebar">
      <div className="payroll-portal-brand">
        <div className="payroll-portal-brand-mark">AM</div>
        <div>
          <strong>Assets</strong>
          <span>Management</span>
        </div>
      </div>
      <nav className="payroll-portal-nav">
        {navSections.map(([section, items]) => (
          <div key={section} className="payroll-portal-nav-section">
            <span>{section}</span>
            {items.map(([label, icon, view]) => (
              <button
                key={label}
                className={`payroll-portal-nav-item ${activeView === view ? 'active' : ''}`}
                onClick={() => t(view)}
              >
                {label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="payroll-portal-profile">
        <div className="employee-profile-avatar">S</div>
        <div className="employee-profile-meta">
          <strong>Sanjana</strong>
          <p>Data Analyst</p>
          <button onClick={() => t('employee-dashboard')}>Exit</button>
        </div>
      </div>
    </aside>
  );
}
```

### Step 4: Add Route Handling
In the main switch/case statement in App.jsx, add:

```javascript
e === 'employee-assets' ? _assetsManagementPage() : ...
```

### Step 5: Add Icons
Add icon support in the icon function for 'assets'.

## CSS Classes Needed

Add to App.css:
- `.assets-metrics` - Metrics container
- `.asset-inventory-card` - Table container
- `.assets-tabs` - Tab navigation
- `.assets-layout` - Layout for activity and returns
- `.status` - Status badges
- `.activity-item` - Activity list item
- `.return-item` - Return list item
- `.asset-policies-card` - Policies container

You can reuse existing `.payroll-portal-*` classes for consistency.

## Data Flow

```
User clicks "Assets" in sidebar
    ↓
_assetsManagementPage() renders
    ↓
useEffect calls fetchAssetsManagement()
    ↓
fetchAssetsManagement() imports assets-management.json
    ↓
Data is displayed in component
    ↓
Later: Replace JSON with real API endpoint
```

## Future Enhancements

1. **Tabs functionality**: Switch between Dashboard, Assign Asset, Asset Tracking, Returns
2. **Search and filter**: Filter assets by type, status, assigned employee
3. **Assign Asset form**: Modal to assign new assets
4. **Asset Tracking**: Real-time location tracking
5. **Return management**: Process asset returns
6. **Reports generation**: Export asset reports

## Migration to Backend API

When backend is ready, update `fetchAssetsManagement()` in services.js:

```javascript
export const fetchAssetsManagement = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/assets`);
  return response.data;
};
```

No component changes needed!
