export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  postedDate: string;
  description: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  avatar: string;
  status: 'active' | 'on-leave' | 'remote';
}

export interface Address {
  id: string;
  type: 'current' | 'permanent';
  fullAddress: string;
  city: string;
  state: string;
  zipCode: string;
  startDate: string;
  endDate: string;
}

export interface Education {
  id: string;
  level: string;
  degree: string;
  institution: string;
  yearOfPassing: string;
  grade: string;
}

export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  duration: string;
  responsibilities: string;
}

export interface Candidate {
  name: string;
  email: string;
  phone: string;
  avatar: string;
  applicationId: string;
  appliedPosition: string;
  appliedDate: string;
  addressHistory: Address[];
  educationHistory: Education[];
  workHistory: WorkExperience[];
}

export interface CurrentStatus {
  stage: string;
  stageColor: string;
  progressPercentage: number;
  estimatedDecision: string;
}

export type ActionItemStatus = 'pending' | 'in-progress' | 'completed';
export type Priority = 'high' | 'medium' | 'low';

export interface ActionItem {
  id: number;
  title: string;
  description: string;
  dueDate: string;
  priority: Priority;
  status: ActionItemStatus;
  icon: string;
  progress?: number;
}

export interface RecentUpdate {
  date: string;
  event: string;
  details: string;
}

export interface DocumentInfo {
  name: string;
  status: string;
  downloadUrl: string;
}

export interface AppState {
  candidate: Candidate;
  currentStatus: CurrentStatus;
  actionItems: ActionItem[];
  recentUpdates: RecentUpdate[];
  documents: {
    [key: string]: DocumentInfo;
  };
  jobs: Job[];
  employees: Employee[];
  adminStats: {
    totalApplications: number;
    activeHiring: number;
    hiresThisMonth: number;
  };
  leaveManagement: {
    balance: { paid: number; sick: number; casual: number };
    history: any[];
  };
}