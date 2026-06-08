import { useCallback, useEffect, useState } from 'react';
import { applyTaskChanges, createTask, runAgentLoop } from './services/agent';
import { triggerCloudTask, verifyToken } from './services/github';
import {
  clearCredentials,
  loadCredentials,
  loadSettings,
  loadTasks,
  saveCredentials,
  saveSettings,
  upsertTask,
} from './services/storage';
import type { AgentTask, AppSettings, Credentials, RepoRef, Screen } from './types';
import { ActivityFeed } from './components/ActivityFeed';
import { BottomNav } from './components/BottomNav';
import { DiffPreview } from './components/DiffPreview';
import { HistoryScreen } from './components/HistoryScreen';
import { PlanReview } from './components/PlanReview';
import { RepoPicker } from './components/RepoPicker';
import { SettingsScreen } from './components/SettingsScreen';
import { SetupScreen } from './components/SetupScreen';
import { StatusBadge } from './components/StatusBadge';
import { TaskComposer } from './components/TaskComposer';

export default function App() {
  const [credentials, setCredentials] = useState<Credentials | null>(loadCredentials);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [screen, setScreen] = useState<Screen>('home');
  const [userLogin, setUserLogin] = useState<string>();
  const [tasks, setTasks] = useState<AgentTask[]>(loadTasks);

  const [selectedRepo, setSelectedRepo] = useState<RepoRef | null>(null);
  const [branch, setBranch] = useState('main');
  const [prompt, setPrompt] = useState('');
  const [activeTask, setActiveTask] = useState<AgentTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [creatingPr, setCreatingPr] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!credentials) return;
    verifyToken(credentials.githubToken)
      .then((u) => setUserLogin(u.login))
      .catch(() => setCredentials(null));
  }, [credentials]);

  const persistTask = useCallback((task: AgentTask) => {
    const updated = { ...task, updatedAt: Date.now() };
    upsertTask(updated);
    setTasks(loadTasks());
    setActiveTask(updated);
    return updated;
  }, []);

  function handleSetupComplete(creds: Credentials) {
    saveCredentials(creds);
    setCredentials(creds);
  }

  function handleLogout() {
    clearCredentials();
    setCredentials(null);
    setScreen('home');
  }

  async function startTask() {
    if (!credentials || !selectedRepo || !prompt.trim()) return;
    setError('');
    setLoading(true);

    const task = createTask(selectedRepo, branch, prompt.trim());
    setActiveTask(task);
    setScreen('task');

    try {
      if (settings.runMode === 'cloud') {
        await triggerCloudTask(
          credentials.githubToken,
          selectedRepo.owner,
          selectedRepo.name,
          prompt.trim(),
          branch,
        );
        const cloudTask = persistTask({
          ...task,
          status: 'running',
          activities: [
            {
              id: crypto.randomUUID(),
              kind: 'info',
              title: 'Cloud task started',
              body: 'GitHub Actions workflow dispatched. Check Actions tab in the repo.',
              timestamp: Date.now(),
            },
          ],
        });
        setActiveTask(cloudTask);
        setLoading(false);
        return;
      }

      const callbacks = {
        onActivity: (item: AgentTask['activities'][0]) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = {
              ...prev,
              activities: [...prev.activities, item],
              updatedAt: Date.now(),
            };
            upsertTask(next);
            return next;
          });
        },
        onStatus: (status: AgentTask['status']) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = { ...prev, status, updatedAt: Date.now() };
            upsertTask(next);
            return next;
          });
        },
        onPlan: (plan: string) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = { ...prev, plan, status: 'awaiting_approval' as const };
            upsertTask(next);
            return next;
          });
        },
        onChange: (change: AgentTask['changes'][0]) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = {
              ...prev,
              changes: [...prev.changes, change],
              updatedAt: Date.now(),
            };
            upsertTask(next);
            return next;
          });
        },
      };

      const result = await runAgentLoop(
        credentials.anthropicApiKey,
        settings.model,
        credentials.githubToken,
        selectedRepo,
        branch,
        prompt.trim(),
        false,
        undefined,
        callbacks,
        settings.maxTurns,
      );

      setActiveTask((prev) => {
        const next = {
          ...(prev ?? task),
          status: (result.plan
            ? 'awaiting_approval'
            : result.changes.length
              ? 'completed'
              : 'failed') as AgentTask['status'],
          plan: result.plan,
          changes: result.changes,
        };
        upsertTask(next);
        setTasks(loadTasks());
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Task failed';
      setError(msg);
      if (activeTask) {
        persistTask({
          ...activeTask,
          status: 'failed',
          activities: [
            ...activeTask.activities,
            {
              id: crypto.randomUUID(),
              kind: 'error',
              title: 'Error',
              body: msg,
              timestamp: Date.now(),
            },
          ],
        });
      }
    } finally {
      setLoading(false);
    }
  }

  async function approvePlan() {
    if (!credentials || !activeTask) return;
    setLoading(true);
    setError('');

    try {
      const callbacks = {
        onActivity: (item: AgentTask['activities'][0]) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = { ...prev, activities: [...prev.activities, item] };
            upsertTask(next);
            return next;
          });
        },
        onStatus: (status: AgentTask['status']) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = { ...prev, status };
            upsertTask(next);
            return next;
          });
        },
        onPlan: () => {},
        onChange: (change: AgentTask['changes'][0]) => {
          setActiveTask((prev) => {
            if (!prev) return prev;
            const next = { ...prev, changes: [...prev.changes, change] };
            upsertTask(next);
            return next;
          });
        },
      };

      await runAgentLoop(
        credentials.anthropicApiKey,
        settings.model,
        credentials.githubToken,
        activeTask.repo,
        activeTask.branch,
        activeTask.prompt,
        true,
        activeTask.plan,
        callbacks,
        settings.maxTurns,
      );

      setActiveTask((prev) => {
        if (!prev) return prev;
        const next = { ...prev, status: 'completed' as const };
        upsertTask(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setLoading(false);
    }
  }

  async function createPr() {
    if (!credentials || !activeTask) return;
    setCreatingPr(true);
    try {
      const { prUrl } = await applyTaskChanges(
        credentials.githubToken,
        activeTask.repo,
        activeTask.branch,
        activeTask,
      );
      persistTask({ ...activeTask, prUrl, status: 'completed' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PR creation failed');
    } finally {
      setCreatingPr(false);
    }
  }

  function openTask(task: AgentTask) {
    setActiveTask(task);
    setSelectedRepo(task.repo);
    setBranch(task.branch);
    setPrompt(task.prompt);
    setScreen('task');
  }

  if (!credentials) {
    return <SetupScreen onComplete={handleSetupComplete} />;
  }

  return (
    <div className="app-shell">
      <main className="app-main">
        {screen === 'home' && (
          <>
            <header className="page-header" style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>New task</h1>
              {userLogin && (
                <span className="user-badge" style={{ marginTop: 8, display: 'inline-block' }}>
                  @{userLogin}
                </span>
              )}
            </header>
            <RepoPicker
              token={credentials.githubToken}
              selected={selectedRepo}
              branch={branch}
              onSelectRepo={setSelectedRepo}
              onSelectBranch={setBranch}
            />
            <TaskComposer
              prompt={prompt}
              disabled={!selectedRepo}
              loading={loading}
              onChange={setPrompt}
              onSubmit={startTask}
            />
          </>
        )}

        {screen === 'task' && activeTask && (
          <>
            <header className="page-header" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setScreen('home')}
                  style={{ padding: '8px 0', minHeight: 'auto' }}
                >
                  ← Back
                </button>
                <StatusBadge status={activeTask.status} />
              </div>
              <p style={{ fontSize: '1rem', lineHeight: 1.5 }}>{activeTask.prompt}</p>
              <span className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {activeTask.repo.fullName} · {activeTask.branch}
              </span>
            </header>

            {error && (
              <p className="setup-error" role="alert" style={{ marginBottom: 16 }}>
                {error}
              </p>
            )}

            {activeTask.status === 'awaiting_approval' && activeTask.plan && (
              <PlanReview
                plan={activeTask.plan}
                loading={loading}
                onApprove={approvePlan}
                onReject={() => {
                  persistTask({ ...activeTask, status: 'failed' });
                  setScreen('home');
                }}
              />
            )}

            <ActivityFeed items={activeTask.activities} loading={loading} />

            <DiffPreview
              changes={activeTask.changes}
              onCreatePr={createPr}
              creating={creatingPr}
              prUrl={activeTask.prUrl}
            />
          </>
        )}

        {screen === 'history' && (
          <HistoryScreen tasks={tasks} onOpenTask={openTask} />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            credentials={credentials}
            settings={settings}
            userLogin={userLogin}
            onSaveSettings={(s) => {
              saveSettings(s);
              setSettings(s);
            }}
            onUpdateCredentials={(c) => {
              saveCredentials(c);
              setCredentials(c);
            }}
            onLogout={handleLogout}
          />
        )}
      </main>

      <BottomNav screen={screen} onNavigate={setScreen} />
    </div>
  );
}
