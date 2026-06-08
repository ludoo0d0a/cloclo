import type { ProposedChange } from '../types';
import './DiffPreview.css';

interface DiffPreviewProps {
  changes: ProposedChange[];
  onCreatePr: () => void;
  creating: boolean;
  prUrl?: string;
}

export function DiffPreview({ changes, onCreatePr, creating, prUrl }: DiffPreviewProps) {
  if (changes.length === 0) return null;

  return (
    <div className="diff-preview card">
      <h3>Proposed changes ({changes.length})</h3>

      <div className="diff-list">
        {changes.map((change) => (
          <details key={change.path} className="diff-item">
            <summary>
              <span className={`diff-action diff-${change.action}`}>{change.action}</span>
              <span className="diff-path mono">{change.path}</span>
            </summary>
            {change.action !== 'delete' && change.content && (
              <pre className="diff-content mono">{change.content.slice(0, 2000)}</pre>
            )}
          </details>
        ))}
      </div>

      {prUrl ? (
        <a href={prUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          View pull request →
        </a>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          onClick={onCreatePr}
          disabled={creating}
        >
          {creating ? (
            <>
              <span className="spinner" />
              Creating PR…
            </>
          ) : (
            'Create pull request'
          )}
        </button>
      )}
    </div>
  );
}
