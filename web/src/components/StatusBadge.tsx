import type { TaskStatus } from '../types';

const LABELS: Record<TaskStatus, string> = {
  draft: 'Draft',
  planning: 'Planning…',
  awaiting_approval: 'Review plan',
  running: 'Running…',
  completed: 'Done',
  failed: 'Failed',
};

interface StatusBadgeProps {
  status: TaskStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>;
}
