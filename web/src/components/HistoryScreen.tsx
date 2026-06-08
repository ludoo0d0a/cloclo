import type { AgentTask } from '../types';
import './HistoryScreen.css';

interface HistoryScreenProps {
  tasks: AgentTask[];
  onOpenTask: (task: AgentTask) => void;
}

const STATUS_LABELS: Record<AgentTask['status'], string> = {
  draft: 'Draft',
  planning: 'Planning',
  awaiting_approval: 'Awaiting approval',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
};

export function HistoryScreen({ tasks, onOpenTask }: HistoryScreenProps) {
  return (
    <div className="history-screen">
      <header className="page-header">
        <h1>Task history</h1>
        <p className="page-subtitle">{tasks.length} tasks</p>
      </header>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">◷</div>
          <h3>No tasks yet</h3>
          <p>Start a new task from the home tab</p>
        </div>
      ) : (
        <div className="history-list">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              className="history-item card"
              onClick={() => onOpenTask(task)}
            >
              <div className="history-item-top">
                <span className={`badge badge-${task.status}`}>
                  {STATUS_LABELS[task.status]}
                </span>
                <time className="history-time">
                  {new Date(task.createdAt).toLocaleDateString()}
                </time>
              </div>
              <p className="history-prompt">{task.prompt}</p>
              <span className="history-repo mono">{task.repo.fullName}</span>
              {task.prUrl && (
                <span className="history-pr">PR created</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
