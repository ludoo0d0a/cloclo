import { useEffect, useState } from 'react';
import { listBranches, listRepos } from '../services/github';
import type { BranchRef, RepoRef } from '../types';
import './RepoPicker.css';

interface RepoPickerProps {
  token: string;
  selected: RepoRef | null;
  branch: string;
  onSelectRepo: (repo: RepoRef) => void;
  onSelectBranch: (branch: string) => void;
}

export function RepoPicker({
  token,
  selected,
  branch,
  onSelectRepo,
  onSelectBranch,
}: RepoPickerProps) {
  const [repos, setRepos] = useState<RepoRef[]>([]);
  const [branches, setBranches] = useState<BranchRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(!selected);

  useEffect(() => {
    listRepos(token)
      .then(setRepos)
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!selected) return;
    listBranches(token, selected.owner, selected.name).then(setBranches);
  }, [token, selected]);

  const filtered = repos.filter(
    (r) =>
      r.fullName.toLowerCase().includes(search.toLowerCase()) ||
      r.name.toLowerCase().includes(search.toLowerCase()),
  );

  if (selected && !expanded) {
    return (
      <button
        type="button"
        className="repo-selected card"
        onClick={() => setExpanded(true)}
      >
        <div className="repo-selected-info">
          <span className="repo-name">{selected.fullName}</span>
          <span className="repo-branch mono">⎇ {branch}</span>
        </div>
        <span className="repo-change">Change</span>
      </button>
    );
  }

  return (
    <div className="repo-picker card">
      <h3>Select repository</h3>

      <input
        className="repo-search"
        type="search"
        placeholder="Search repos…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search repositories"
      />

      <div className="repo-list">
        {loading &&
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="repo-item skeleton" style={{ height: 56 }} />
          ))}

        {!loading && filtered.length === 0 && (
          <p className="repo-empty">No repositories found</p>
        )}

        {filtered.map((repo) => (
          <button
            key={repo.fullName}
            type="button"
            className={`repo-item ${selected?.fullName === repo.fullName ? 'selected' : ''}`}
            onClick={() => {
              onSelectRepo(repo);
              onSelectBranch(repo.defaultBranch);
              setExpanded(false);
            }}
          >
            <span className="repo-item-name">{repo.fullName}</span>
            {repo.private && <span className="repo-private">Private</span>}
          </button>
        ))}
      </div>

      {selected && branches.length > 0 && (
        <div className="branch-picker">
          <label htmlFor="branch-select">Branch</label>
          <select
            id="branch-select"
            value={branch}
            onChange={(e) => onSelectBranch(e.target.value)}
          >
            {branches.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
