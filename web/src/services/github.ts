import { Octokit } from '@octokit/rest';
import type { BranchRef, ProposedChange, RepoRef } from '../types';

export function createOctokit(token: string): Octokit {
  return new Octokit({ auth: token });
}

export async function verifyToken(token: string): Promise<{ login: string; avatarUrl: string }> {
  const octokit = createOctokit(token);
  const { data } = await octokit.users.getAuthenticated();
  return { login: data.login, avatarUrl: data.avatar_url };
}

export async function listRepos(token: string, page = 1): Promise<RepoRef[]> {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: 'updated',
    per_page: 30,
    page,
  });

  return data.map((repo) => ({
    owner: repo.owner.login,
    name: repo.name,
    fullName: repo.full_name,
    defaultBranch: repo.default_branch ?? 'main',
    private: repo.private,
  }));
}

export async function listBranches(
  token: string,
  owner: string,
  repo: string,
): Promise<BranchRef[]> {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.listBranches({ owner, repo, per_page: 50 });
  return data.map((b) => ({ name: b.name, sha: b.commit.sha }));
}

export async function getFileTree(
  token: string,
  owner: string,
  repo: string,
  ref: string,
): Promise<string[]> {
  const octokit = createOctokit(token);
  const { data } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: ref,
    recursive: '1',
  });

  return (data.tree ?? [])
    .filter((item) => item.type === 'blob' && item.path)
    .map((item) => item.path!)
    .slice(0, 500);
}

export async function readFile(
  token: string,
  owner: string,
  repo: string,
  path: string,
  ref: string,
): Promise<string | null> {
  const octokit = createOctokit(token);
  try {
    const { data } = await octokit.repos.getContent({ owner, repo, path, ref });
    if (Array.isArray(data) || data.type !== 'file' || !('content' in data)) return null;
    return atob(data.content.replace(/\n/g, ''));
  } catch {
    return null;
  }
}

export async function searchInRepo(
  token: string,
  owner: string,
  repo: string,
  query: string,
): Promise<Array<{ path: string; fragment: string }>> {
  const octokit = createOctokit(token);
  const q = `${query} repo:${owner}/${repo}`;
  const { data } = await octokit.search.code({ q, per_page: 10 });
  return data.items.map((item) => ({
    path: item.path,
    fragment: item.text_matches?.[0]?.fragment ?? '',
  }));
}

export async function getBranchSha(
  token: string,
  owner: string,
  repo: string,
  branch: string,
): Promise<string> {
  const octokit = createOctokit(token);
  const { data } = await octokit.repos.getBranch({ owner, repo, branch });
  return data.commit.sha;
}

export async function createBranch(
  token: string,
  owner: string,
  repo: string,
  branchName: string,
  fromSha: string,
): Promise<void> {
  const octokit = createOctokit(token);
  await octokit.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branchName}`,
    sha: fromSha,
  });
}

export async function applyChanges(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  changes: ProposedChange[],
  message: string,
): Promise<void> {
  const octokit = createOctokit(token);

  for (const change of changes) {
    if (change.action === 'delete') {
      let sha: string | undefined;
      try {
        const { data } = await octokit.repos.getContent({ owner, repo, path: change.path, ref: branch });
        if (!Array.isArray(data) && 'sha' in data) sha = data.sha;
      } catch {
        continue;
      }
      if (sha) {
        await octokit.repos.deleteFile({
          owner,
          repo,
          path: change.path,
          message,
          sha,
          branch,
        });
      }
      continue;
    }

    let sha: string | undefined;
    try {
      const { data } = await octokit.repos.getContent({ owner, repo, path: change.path, ref: branch });
      if (!Array.isArray(data) && 'sha' in data) sha = data.sha;
    } catch {
      sha = undefined;
    }

    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path: change.path,
      message,
      content: btoa(unescape(encodeURIComponent(change.content))),
      branch,
      sha,
    });
  }
}

export async function createPullRequest(
  token: string,
  owner: string,
  repo: string,
  head: string,
  base: string,
  title: string,
  body: string,
): Promise<string> {
  const octokit = createOctokit(token);
  const { data } = await octokit.pulls.create({
    owner,
    repo,
    head,
    base,
    title,
    body,
  });
  return data.html_url;
}

export async function triggerCloudTask(
  token: string,
  owner: string,
  repo: string,
  prompt: string,
  branch: string,
): Promise<void> {
  const octokit = createOctokit(token);
  await octokit.actions.createWorkflowDispatch({
    owner,
    repo,
    workflow_id: 'agent-task.yml',
    ref: branch,
    inputs: { prompt, target_branch: branch },
  });
}
