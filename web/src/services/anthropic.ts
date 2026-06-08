export interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | AnthropicContentBlock[];
}

export interface AnthropicContentBlock {
  type: 'text' | 'tool_use' | 'tool_result';
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  content?: string;
  is_error?: boolean;
}

export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface AnthropicResponse {
  id: string;
  content: AnthropicContentBlock[];
  stop_reason: string | null;
  usage?: { input_tokens: number; output_tokens: number };
}

const AGENT_TOOLS: AnthropicTool[] = [
  {
    name: 'list_files',
    description: 'List files in the repository. Use to understand project structure.',
    input_schema: {
      type: 'object',
      properties: {
        prefix: { type: 'string', description: 'Optional path prefix filter' },
      },
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file from the repository.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path relative to repo root' },
      },
      required: ['path'],
    },
  },
  {
    name: 'search_code',
    description: 'Search for code patterns in the repository.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
      },
      required: ['query'],
    },
  },
  {
    name: 'propose_plan',
    description: 'Present a structured plan for the user to approve before making changes.',
    input_schema: {
      type: 'object',
      properties: {
        plan: { type: 'string', description: 'Markdown plan with steps' },
      },
      required: ['plan'],
    },
  },
  {
    name: 'propose_change',
    description: 'Propose a file change (create, update, or delete). Call once per file.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        action: { type: 'string', enum: ['create', 'update', 'delete'] },
        content: { type: 'string', description: 'Full new file content (empty for delete)' },
        summary: { type: 'string', description: 'Brief description of this change' },
      },
      required: ['path', 'action', 'summary'],
    },
  },
];

export function getAgentTools(): AnthropicTool[] {
  return AGENT_TOOLS;
}

export async function callAnthropic(
  apiKey: string,
  model: string,
  system: string,
  messages: AnthropicMessage[],
  maxTokens = 8192,
): Promise<AnthropicResponse> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      tools: AGENT_TOOLS,
      messages,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${err}`);
  }

  return response.json() as Promise<AnthropicResponse>;
}

export function extractText(blocks: AnthropicContentBlock[]): string {
  return blocks
    .filter((b) => b.type === 'text' && b.text)
    .map((b) => b.text!)
    .join('\n');
}

export function extractToolUses(blocks: AnthropicContentBlock[]): AnthropicContentBlock[] {
  return blocks.filter((b) => b.type === 'tool_use');
}
