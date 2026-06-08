import './TaskComposer.css';

interface TaskComposerProps {
  prompt: string;
  disabled: boolean;
  loading: boolean;
  onChange: (prompt: string) => void;
  onSubmit: () => void;
}

const SUGGESTIONS = [
  'Fix failing CI tests',
  'Add unit tests for auth module',
  'Update dependencies safely',
  'Improve error handling in API routes',
  'Add README documentation',
];

export function TaskComposer({
  prompt,
  disabled,
  loading,
  onChange,
  onSubmit,
}: TaskComposerProps) {
  return (
    <div className="task-composer card">
      <h3>What should Claude do?</h3>
      <p className="composer-hint">
        Be specific — describe the bug, feature, or files to touch.
      </p>

      <textarea
        value={prompt}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. Fix the null pointer in UserService when email is empty, add a test"
        disabled={disabled}
        rows={5}
        aria-label="Task prompt"
      />

      <div className="suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="suggestion-chip"
            onClick={() => onChange(s)}
            disabled={disabled}
          >
            {s}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={onSubmit}
        disabled={disabled || loading || !prompt.trim()}
      >
        {loading ? (
          <>
            <span className="spinner" />
            Starting agent…
          </>
        ) : (
          '▶ Start task'
        )}
      </button>
    </div>
  );
}
