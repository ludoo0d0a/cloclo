import type { ActivityItem, AgentTask, ProposedChange, RepoRef } from '../types';
import {
  applyChanges,
  createBranch,
  createPullRequest,
  getBranchSha,
  getFileTree,
  readFile,
  searchInRepo,
} from './github';
import {
  callAnthropic,
  extractText,
  extractToolUses,
  type AnthropicMessage,
} from './anthropic';

function uid(): string {
  return crypto.randomUUID();
}

function activity(kind: ActivityItem['kind'], title: string, body?: string): ActivityItem {
  return { id: uid(), kind, title, body, timestamp: Date.now() };
}

const SYSTEM_PROMPT = `You are Cloclo, an autonomous coding agent (alternative to Google Jules).
You work on a remote GitHub repository. Your workflow:
1. Explore the repo (list_files, read_file, search_code)
2. Propose a clear plan with propose_plan — wait for user approval
3. After approval, propose each file change with propose_change
4. Be concise. Prefer small, focused changes.
5. Never invent file paths — always verify they exist or clearly mark as create.
Respond in the same language as the user's prompt when possible.`;

export interface AgentCallbacks {
  onActivity: (item: ActivityItem) => void;
  onStatus: (status: AgentTask['status']) => void;
  onPlan: (plan: string) => void;
  onChange: (change: ProposedChange) => void;
}

export async function runAgentLoop(
  apiKey: string,
  model: string,
  githubToken: string,
  repo: RepoRef,
  branch: string,
  prompt: string,
  approved: boolean,
  existingPlan: string | undefined,
  callbacks: AgentCallbacks,
  maxTurns = 12,
): Promise<{ plan?: string; changes: ProposedChange[]; summary: string }> {
  const changes: ProposedChange[] = [];
  let plan = existingPlan;
  const messages: AnthropicMessage[] = [];

  const userPrompt = approved
    ? `The user approved the plan. Implement the changes now using propose_change for each file.\n\nOriginal task: ${prompt}`
    : prompt;

  messages.push({ role: 'user', content: userPrompt });
  callbacks.onStatus(approved ? 'running' : 'planning');

  let turns = 0;
  let summary = '';

  while (turns < maxTurns) {
    turns++;
    const response = await callAnthropic(apiKey, model, SYSTEM_PROMPT, messages);
    const text = extractText(response.content);
    if (text) {
      callbacks.onActivity(activity('info', 'Claude', text));
      summary = text;
    }

    const toolUses = extractToolUses(response.content);
    if (toolUses.length === 0) break;

    messages.push({ role: 'assistant', content: response.content });

    const toolResults: AnthropicMessage['content'] = [];

    for (const tool of toolUses) {
      const input = (tool.input ?? {}) as Record<string, string>;
      let result: string;

      try {
        switch (tool.name) {
          case 'list_files': {
            callbacks.onActivity(activity('tool', 'list_files', input.prefix ?? '/'));
            const sha = await getBranchSha(githubToken, repo.owner, repo.name, branch);
            let files = await getFileTree(githubToken, repo.owner, repo.name, sha);
            if (input.prefix) {
              files = files.filter((f) => f.startsWith(input.prefix));
            }
            result = files.slice(0, 100).join('\n') || 'No files found';
            break;
          }
          case 'read_file': {
            callbacks.onActivity(activity('tool', 'read_file', input.path));
            const content = await readFile(
              githubToken,
              repo.owner,
              repo.name,
              input.path,
              branch,
            );
            result = content ?? `File not found: ${input.path}`;
            break;
          }
          case 'search_code': {
            callbacks.onActivity(activity('tool', 'search_code', input.query));
            const hits = await searchInRepo(
              githubToken,
              repo.owner,
              repo.name,
              input.query,
            );
            result =
              hits.map((h) => `${h.path}: ${h.fragment}`).join('\n') || 'No results';
            break;
          }
          case 'propose_plan': {
            plan = input.plan;
            callbacks.onPlan(plan);
            callbacks.onStatus('awaiting_approval');
            callbacks.onActivity(activity('plan', 'Plan ready', plan));
            result = 'Plan submitted. Awaiting user approval.';
            break;
          }
          case 'propose_change': {
            const change: ProposedChange = {
              path: input.path,
              action: input.action as ProposedChange['action'],
              content: input.content ?? '',
            };
            changes.push(change);
            callbacks.onChange(change);
            callbacks.onActivity(
              activity('diff', `${input.action}: ${input.path}`, input.summary),
            );
            result = `Change recorded for ${input.path}`;
            break;
          }
          default:
            result = `Unknown tool: ${tool.name}`;
        }
      } catch (err) {
        result = `Error: ${err instanceof Error ? err.message : String(err)}`;
        callbacks.onActivity(activity('error', tool.name!, result));
      }

      toolResults.push({
        type: 'tool_result',
        tool_use_id: tool.id!,
        content: result,
      });
    }

    messages.push({ role: 'user', content: toolResults });

    if (!approved && plan) break;
    if (approved && response.stop_reason === 'end_turn' && changes.length > 0) break;
  }

  return { plan, changes, summary };
}

export async function applyTaskChanges(
  githubToken: string,
  repo: RepoRef,
  baseBranch: string,
  task: AgentTask,
): Promise<{ branchName: string; prUrl: string }> {
  const slug = task.id.slice(0, 8);
  const branchName = `cloclo/${slug}`;
  const baseSha = await getBranchSha(githubToken, repo.owner, repo.name, baseBranch);

  await createBranch(githubToken, repo.owner, repo.name, branchName, baseSha);
  await applyChanges(
    githubToken,
    repo.owner,
    repo.name,
    branchName,
    task.changes,
    `cloclo: ${task.prompt.slice(0, 72)}`,
  );

  const prUrl = await createPullRequest(
    githubToken,
    repo.owner,
    repo.name,
    branchName,
    baseBranch,
    `cloclo: ${task.prompt.slice(0, 80)}`,
    [
      '## Summary',
      task.plan ?? task.prompt,
      '',
      '## Changes',
      ...task.changes.map((c) => `- \`${c.action}\` ${c.path}`),
      '',
      '_Generated by [Cloclo](https://github.com/ludoo0d0a/cloclo)_',
    ].join('\n'),
  );

  return { branchName, prUrl };
}

export function createTask(repo: RepoRef, branch: string, prompt: string): AgentTask {
  const now = Date.now();
  return {
    id: uid(),
    prompt,
    repo,
    branch,
    status: 'draft',
    changes: [],
    activities: [],
    createdAt: now,
    updatedAt: now,
  };
}
