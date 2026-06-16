import dashboardData from '../data/employee-dashboard.json';
import './Dashboard.css';

const Dashboard = () => {
  const { employee, welcomeMessage, metrics, quickActions, recentActivities } = dashboardData;

  return (
    <div className="dashboard-container">
      {/* Header with Mobile view in mind */}
      <header className="header">
        <div className="user-profile">
          <div className="avatar">{employee.avatar}</div>
          <div>
            <div style={{ fontWeight: 'bold' }}>{employee.name}</div>
            <div style={{ fontSize: '0.75rem', color: '#666' }}>{employee.role}</div>
          </div>
        </div>
        <button className="action-btn" style={{ padding: '8px 12px' }}>Logout</button>
      </header>

      <section className="welcome-section">
        <h1>{welcomeMessage.greeting}</h1>
        <p>{welcomeMessage.subtitle}</p>
      </section>

      {/* Key Metrics - Responsive Grid */}
      <div className="metrics-grid">
        {metrics.map((item, idx) => (
          <div key={idx} className={`card border-${item.color}`}>
            <span className="label">{item.label}</span>
            <span className="value">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Quick Actions - Larger tap targets for mobile */}
      <h2 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Quick Actions</h2>
      <div className="quick-actions-grid">
        {quickActions.map((action, idx) => (
          <div key={idx} className="action-btn">
            <div style={{ marginBottom: '8px' }}>
              {/* Icon placeholder */}
              <span role="img" aria-label={action.label}>
                {action.icon === 'rupee' ? '₹' : action.icon === 'calendar' ? '📅' : '📝'}
              </span>
            </div>
            <div style={{ fontSize: '0.85rem' }}>{action.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Activities - Simple vertical stack */}
      <h2 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Recent Activity</h2>
      <div className="activity-list">
        {recentActivities.map((act, idx) => (
          <div key={idx} className="activity-item">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '0.9rem' }}>{act.activity}</strong>
              <span style={{ fontSize: '0.75rem', color: '#999' }}>{act.date}</span>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#444' }}>{act.details}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
