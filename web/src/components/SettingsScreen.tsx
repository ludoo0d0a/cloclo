import { useState } from 'react';
import type { AppSettings, Credentials } from '../types';
import './SettingsScreen.css';

interface SettingsScreenProps {
  credentials: Credentials;
  settings: AppSettings;
  userLogin?: string;
  onSaveSettings: (settings: AppSettings) => void;
  onUpdateCredentials: (credentials: Credentials) => void;
  onLogout: () => void;
}

const MODELS = [
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
  { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
  { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku (fast)' },
];

export function SettingsScreen({
  credentials,
  settings,
  userLogin,
  onSaveSettings,
  onUpdateCredentials,
  onLogout,
}: SettingsScreenProps) {
  const [localSettings, setLocalSettings] = useState(settings);
  const [ghToken, setGhToken] = useState(credentials.githubToken);
  const [apiKey, setApiKey] = useState(credentials.anthropicApiKey);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    onSaveSettings(localSettings);
    onUpdateCredentials({
      githubToken: ghToken.trim(),
      anthropicApiKey: apiKey.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="settings-screen">
      <header className="page-header">
        <h1>Settings</h1>
        {userLogin && <span className="user-badge">@{userLogin}</span>}
      </header>

      <div className="card">
        <h3>Agent model</h3>
        <div className="input-group">
          <label htmlFor="model">Claude model</label>
          <select
            id="model"
            value={localSettings.model}
            onChange={(e) =>
              setLocalSettings({ ...localSettings, model: e.target.value })
            }
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label htmlFor="turns">Max agent turns</label>
          <input
            id="turns"
            type="number"
            min={4}
            max={30}
            value={localSettings.maxTurns}
            onChange={(e) =>
              setLocalSettings({
                ...localSettings,
                maxTurns: parseInt(e.target.value, 10) || 12,
              })
            }
          />
        </div>

        <div className="input-group">
          <label htmlFor="mode">Run mode</label>
          <select
            id="mode"
            value={localSettings.runMode}
            onChange={(e) =>
              setLocalSettings({
                ...localSettings,
                runMode: e.target.value as AppSettings['runMode'],
              })
            }
          >
            <option value="browser">Browser (API key in app)</option>
            <option value="cloud">Cloud (GitHub Actions + secrets)</option>
          </select>
          <span className="field-hint">
            Cloud mode triggers <code>agent-task.yml</code> in the target repo
          </span>
        </div>
      </div>

      <div className="card">
        <h3>API credentials</h3>
        <div className="input-group">
          <label htmlFor="settings-gh">GitHub token</label>
          <input
            id="settings-gh"
            type="password"
            value={ghToken}
            onChange={(e) => setGhToken(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label htmlFor="settings-api">Anthropic API key</label>
          <input
            id="settings-api"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={handleSave}>
        {saved ? '✓ Saved' : 'Save settings'}
      </button>

      <button type="button" className="btn btn-danger" onClick={onLogout} style={{ marginTop: 12 }}>
        Disconnect
      </button>

      <p className="settings-footer">
        Deployed on GitHub Pages · Keys stored locally only
      </p>
    </div>
  );
}
