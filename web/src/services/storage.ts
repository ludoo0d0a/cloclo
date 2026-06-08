import type { AgentTask, AppSettings, Credentials } from '../types';

const KEYS = {
  credentials: 'cloclo.credentials',
  tasks: 'cloclo.tasks',
  settings: 'cloclo.settings',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  model: 'claude-sonnet-4-20250514',
  maxTurns: 12,
  runMode: 'browser',
};

export function loadCredentials(): Credentials | null {
  try {
    const raw = localStorage.getItem(KEYS.credentials);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Credentials;
    if (!parsed.githubToken || !parsed.anthropicApiKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCredentials(credentials: Credentials): void {
  localStorage.setItem(KEYS.credentials, JSON.stringify(credentials));
}

export function clearCredentials(): void {
  localStorage.removeItem(KEYS.credentials);
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function loadTasks(): AgentTask[] {
  try {
    const raw = localStorage.getItem(KEYS.tasks);
    if (!raw) return [];
    return JSON.parse(raw) as AgentTask[];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: AgentTask[]): void {
  localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
}

export function upsertTask(task: AgentTask): void {
  const tasks = loadTasks();
  const index = tasks.findIndex((t) => t.id === task.id);
  if (index >= 0) {
    tasks[index] = task;
  } else {
    tasks.unshift(task);
  }
  saveTasks(tasks.slice(0, 50));
}
