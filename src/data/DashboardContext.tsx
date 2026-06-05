import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AppState, ActionItemStatus } from './dashboard';
import initialData from '../data/candidate-dashboard.json';

interface DashboardContextType {
  data: AppState;
  updateActionItemStatus: (id: number, status: ActionItemStatus) => void;
  applyForJob: (jobId: string) => void;
  refreshData: () => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Central State for all screens
  const [data, setData] = useState<AppState>(initialData as any);

  const updateActionItemStatus = (id: number, status: ActionItemStatus) => {
    setData((prev) => ({
      ...prev,
      // Dynamically updates the onboarding tasks
      actionItems: prev.actionItems.map((item) =>
        item.id === id ? { ...item, status, progress: status === 'completed' ? 100 : item.progress } : item
      ),
    }));
  };

  // Simulated Job Application logic
  const applyForJob = (jobId: string) => {
    setData(prev => ({
      ...prev,
      adminStats: {
        ...prev.adminStats,
        totalApplications: prev.adminStats.totalApplications + 1
      }
    }));
    alert(`Application submitted for Job ID: ${jobId}`);
  };

  const refreshData = () => {
    setData(initialData as any);
  };

  return (
    <DashboardContext.Provider value={{ data, updateActionItemStatus, applyForJob, refreshData }}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};