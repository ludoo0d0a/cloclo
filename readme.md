# Cloclo

A **Jules alternative** — autonomous AI coding agent for GitHub repos, powered by **Claude** (Anthropic API + Agent SDK).

Mobile-first web app. Pick a repo, describe a task, review the plan, approve changes, and open a PR.

**Live demo:** https://ludoo0d0a.github.io/cloclo/

## Features

- **Phone-first UI** — large touch targets, bottom nav, safe-area support
- **GitHub integration** — browse repos, read/search code, create branches & PRs
- **Claude agent loop** — plan → approve → implement (browser mode)
- **Cloud mode** — full Claude Agent SDK via GitHub Actions (like Jules VM)
- **GitHub Pages** — static SPA, no backend server

## Quick start (local)

```bash
cd web
npm install
npm run dev
```

Open http://localhost:5173 and enter:

1. **GitHub token** — `repo` scope (add `workflow` for cloud mode)
2. **Anthropic API key** — from [console.anthropic.com](https://console.anthropic.com/)

Keys are stored in `localStorage` only — never sent to our servers.

## Deployment (GitHub Pages)

### 1. Enable GitHub Pages

Repo → **Settings** → **Pages** → Source: **GitHub Actions**

### 2. GitHub Action secrets

| Secret | Required | Purpose |
|--------|----------|---------|
| `ANTHROPIC_API_KEY` | Cloud mode | Claude Agent SDK in `agent-task.yml` |

`GITHUB_TOKEN` is provided automatically in workflows.

### 3. Push to `main`

The `deploy.yml` workflow builds the Vite app and publishes to GitHub Pages.

```bash
git push origin main
```

## Cloud agent mode

For heavy tasks (full filesystem + bash, like Jules):

1. Copy `.github/workflows/agent-task.yml` into your **target repo** (or use this repo)
2. Add `ANTHROPIC_API_KEY` to that repo's secrets
3. In Cloclo → **Settings** → Run mode: **Cloud**
4. Submit a task — it dispatches the workflow via GitHub API

The workflow clones the repo, runs Claude Agent SDK, commits to `cloclo/run-*`, and opens a PR.

## Architecture

```
┌─────────────────────────────────────────┐
│  Cloclo SPA (GitHub Pages)              │
│  React + Vite · mobile-first            │
├─────────────────────────────────────────┤
│  Browser mode                           │
│  Anthropic Messages API + tool loop     │
│  GitHub REST API (user token)           │
├─────────────────────────────────────────┤
│  Cloud mode                             │
│  workflow_dispatch → agent-task.yml     │
│  @anthropic-ai/claude-agent-sdk         │
└─────────────────────────────────────────┘
```

## CI/CD

| Workflow | Trigger | Action |
|----------|---------|--------|
| `deploy.yml` | Push to `main` | Build & deploy to GitHub Pages |
| `agent-task.yml` | Manual / API dispatch | Run Claude Agent SDK, create PR |

## Security notes

- API keys in the browser are stored locally — use fine-grained tokens with minimal scopes
- Cloud workflows run in GitHub-hosted VMs with your repo secrets
- Review agent plans and diffs before merging PRs

## License

MIT
