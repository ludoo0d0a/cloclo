import './PlanReview.css';

interface PlanReviewProps {
  plan: string;
  loading: boolean;
  onApprove: () => void;
  onReject: () => void;
}

export function PlanReview({ plan, loading, onApprove, onReject }: PlanReviewProps) {
  return (
    <div className="plan-review card">
      <div className="plan-header">
        <span className="plan-icon">📋</span>
        <h3>Review plan</h3>
      </div>
      <p className="plan-subtitle">Claude proposed this approach. Approve to start coding.</p>

      <div className="plan-body">
        <pre>{plan}</pre>
      </div>

      <div className="plan-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onApprove}
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : '✓ Approve & run'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onReject}
          disabled={loading}
        >
          Cancel task
        </button>
      </div>
    </div>
  );
}
