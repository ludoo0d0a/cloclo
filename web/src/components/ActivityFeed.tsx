import type { ActivityItem } from '../types';
import './ActivityFeed.css';

interface ActivityFeedProps {
  items: ActivityItem[];
  loading?: boolean;
}

const KIND_ICONS: Record<ActivityItem['kind'], string> = {
  info: '💬',
  tool: '🔧',
  plan: '📋',
  diff: '📝',
  error: '⚠️',
  success: '✅',
};

export function ActivityFeed({ items, loading }: ActivityFeedProps) {
  if (items.length === 0 && !loading) return null;

  return (
    <div className="activity-feed card">
      <h3>Activity</h3>
      <div className="activity-list">
        {items.map((item) => (
          <div key={item.id} className={`activity-item activity-${item.kind}`}>
            <span className="activity-icon" aria-hidden>
              {KIND_ICONS[item.kind]}
            </span>
            <div className="activity-content">
              <span className="activity-title">{item.title}</span>
              {item.body && (
                <p className="activity-body mono">{item.body}</p>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="activity-item activity-loading">
            <span className="spinner" />
            <span>Agent working…</span>
          </div>
        )}
      </div>
    </div>
  );
}
