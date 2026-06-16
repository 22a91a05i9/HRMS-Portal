// Example: How to integrate API services into your components
// This is a template showing how to refactor hardcoded data to use the API service layer

import { useState, useEffect } from 'react';
import { fetchEmployeeDashboardData } from './api/services';

/**
 * EXAMPLE: Employee Dashboard Component with API Integration
 * 
 * This shows the pattern you should follow for all other screens.
 * Simply replace the hardcoded data with API service calls.
 */

export function EmployeeDashboardExample() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const dashboardData = await fetchEmployeeDashboardData();
        setData(dashboardData);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data');
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!data) {
    return <div className="no-data">No data available</div>;
  }

  // Now use data object instead of hardcoded values
  const { employee, welcomeMessage, metrics, quickActions, recentActivities } = data;

  return (
    <div className="employee-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div>
          <h1>{welcomeMessage.greeting}, {employee.name}!</h1>
          <p>{welcomeMessage.subtitle}</p>
        </div>
      </header>

      {/* Metrics Section */}
      <section className="metrics-section">
        {metrics && metrics.map((metric) => (
          <div key={metric.label} className="metric-card">
            <span className={`icon ${metric.color}`}>{metric.icon}</span>
            <strong>{metric.value}</strong>
            <span className="label">{metric.label}</span>
          </div>
        ))}
      </section>

      {/* Quick Actions */}
      <section className="quick-actions">
        {quickActions && quickActions.map((action) => (
          <button key={action.label} className="action-btn">
            <span className="icon">{action.icon}</span>
            {action.label}
          </button>
        ))}
      </section>

      {/* Recent Activities */}
      <section className="recent-activities">
        <h2>Recent Activities</h2>
        {recentActivities && recentActivities.map((activity, index) => (
          <div key={index} className="activity-item">
            <strong>{activity.activity}</strong>
            <p>{activity.details}</p>
            <small>{activity.date}</small>
          </div>
        ))}
      </section>
    </div>
  );
}

// ============================================================================
// INTEGRATION STEPS FOR OTHER SCREENS
// ============================================================================

/*
  1. PERSONAL INFO PAGE
  
  import { fetchPersonalInfo } from './api/services';
  
  useEffect(() => {
    const loadData = async () => {
      const personalData = await fetchPersonalInfo();
      // Update state with personalData.personalInfo, personalData.contactInfo, etc.
    };
    loadData();
  }, []);

  2. EMPLOYMENT INFO PAGE
  
  import { fetchEmploymentInfo } from './api/services';
  
  useEffect(() => {
    const loadData = async () => {
      const empData = await fetchEmploymentInfo();
      // Use empData.employmentInfo, empData.compensation, etc.
    };
    loadData();
  }, []);

  3. PAYROLL DASHBOARD
  
  import { fetchPayrollDashboard } from './api/services';
  
  useEffect(() => {
    const loadData = async () => {
      const payrollData = await fetchPayrollDashboard();
      // Use payrollData.payrollMetrics, payrollData.alerts, etc.
    };
    loadData();
  }, []);

  4. LEAVE MANAGEMENT
  
  import { fetchLeaveManagement } from './api/services';
  
  useEffect(() => {
    const loadData = async () => {
      const leaveData = await fetchLeaveManagement();
      // Use leaveData.leaveBalance, leaveData.leaveRequests, etc.
    };
    loadData();
  }, []);

  And so on for all other screens...
*/

// ============================================================================
// PATTERN FOR ALL API INTEGRATION
// ============================================================================

/*
  STEP 1: Import the service
  import { fetchSomeData } from './api/services';

  STEP 2: Create state for data, loading, error
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  STEP 3: Add useEffect to fetch data on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const result = await fetchSomeData();
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  STEP 4: Handle states in JSX
  if (loading) return <LoadingComponent />;
  if (error) return <ErrorComponent error={error} />;
  if (!data) return <NoDataComponent />;

  STEP 5: Use data in JSX instead of hardcoded values
  <h1>{data.title}</h1>
  {data.items.map(item => <ItemComponent key={item.id} item={item} />)}
*/
