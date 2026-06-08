import { useState } from 'react';
import { verifyToken } from '../services/github';
import type { Credentials } from '../types';
import './SetupScreen.css';

interface SetupScreenProps {
  onComplete: (credentials: Credentials) => void;
}

export function SetupScreen({ onComplete }: SetupScreenProps) {
  const [githubToken, setGithubToken] = useState('');
  const [anthropicApiKey, setAnthropicApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await verifyToken(githubToken.trim());
      onComplete({
        githubToken: githubToken.trim(),
        anthropicApiKey: anthropicApiKey.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="setup-screen">
      <div className="setup-hero">
        <div className="setup-logo">⬡</div>
        <h1>Cloclo</h1>
        <p className="setup-tagline">
          Autonomous coding agent for your GitHub repos — powered by Claude.
        </p>
      </div>

      <form className="setup-form card" onSubmit={handleSubmit}>
        <h2>Connect your accounts</h2>
        <p className="setup-hint">
          Keys stay on your device (localStorage). Never sent to our servers.
        </p>

        <div className="input-group">
          <label htmlFor="gh-token">GitHub token</label>
          <input
            id="gh-token"
            type="password"
            placeholder="ghp_… or github_pat_…"
            value={githubToken}
            onChange={(e) => setGithubToken(e.target.value)}
            required
            autoComplete="off"
          />
          <span className="field-hint">
            Needs <code>repo</code> and <code>workflow</code> scopes for cloud mode
          </span>
        </div>

        <div className="input-group">
          <label htmlFor="api-key">Anthropic API key</label>
          <input
            id="api-key"
            type="password"
            placeholder="sk-ant-…"
            value={anthropicApiKey}
            onChange={(e) => setAnthropicApiKey(e.target.value)}
            required
            autoComplete="off"
          />
          <span className="field-hint">
            Powers the Claude agent loop (Messages API + tools)
          </span>
        </div>

        {error && <p className="setup-error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <span className="spinner" /> : 'Get started'}
        </button>
      </form>

      <div className="setup-features">
        <div className="feature-pill">📱 Mobile-first</div>
        <div className="feature-pill">🔀 Auto PR</div>
        <div className="feature-pill">📋 Plan review</div>
      </div>
    </div>
  );
}
