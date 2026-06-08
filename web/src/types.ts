export interface Credentials {
  githubToken: string;
  anthropicApiKey: string;
}

export interface RepoRef {
  owner: string;
  name: string;
  fullName: string;
  defaultBranch: string;
  private: boolean;
}

export interface BranchRef {
  name: string;
  sha: string;
}

export type TaskStatus =
  | 'draft'
  | 'planning'
  | 'awaiting_approval'
  | 'running'
  | 'completed'
  | 'failed';

export type ActivityKind =
  | 'info'
  | 'tool'
  | 'plan'
  | 'diff'
  | 'error'
  | 'success';

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  body?: string;
  timestamp: number;
}

export interface ProposedChange {
  path: string;
  content: string;
  action: 'create' | 'update' | 'delete';
}

export interface AgentTask {
  id: string;
  prompt: string;
  repo: RepoRef;
  branch: string;
  status: TaskStatus;
  plan?: string;
  changes: ProposedChange[];
  activities: ActivityItem[];
  prUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  model: string;
  maxTurns: number;
  runMode: 'browser' | 'cloud';
}

export type Screen = 'home' | 'task' | 'history' | 'settings';
