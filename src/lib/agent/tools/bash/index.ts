import { spawn } from 'child_process';
import type { ToolDefinition } from '../types.js';

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_CHARS = 30_000;

interface BashResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
}

function runBash(command: string, timeoutMs: number): Promise<BashResult> {
  return new Promise((resolve) => {
    const shell = process.env.SHELL ?? '/bin/sh';
    const child = spawn(shell, ['-c', command], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: code, timedOut });
    });
  });
}

function truncate(text: string, maxChars: number): { text: string; truncated: boolean } {
  if (text.length <= maxChars) return { text, truncated: false };
  return { text: text.slice(0, maxChars), truncated: true };
}

const bash: ToolDefinition = {
  name: 'bash',
  description: `Executes a given bash command in the user's shell. Working directory persists between commands via absolute paths; shell state does not.

IMPORTANT: This tool is for terminal operations like git, npm, docker, package managers, running tests, build commands, etc. DO NOT use it for file operations (reading, writing, editing, searching, finding files) — use the specialized tools (file_read, file_edit, file_write, glob, grep) instead.

Before executing:
1. If the command will create new directories or files, first verify the parent directory exists.
2. Always quote file paths that contain spaces with double quotes.
3. Write a clear, concise description of what the command does (5-10 words for simple commands; more context for complex piped or obscure commands).

Usage notes:
- The command argument is required.
- You can specify an optional timeout in milliseconds (up to ${DEFAULT_TIMEOUT_MS}ms). Default timeout is ${DEFAULT_TIMEOUT_MS}ms.
- When issuing multiple independent commands, make multiple bash tool calls in parallel. Chain dependent commands with '&&'.
- Use ';' only when you need sequential execution but don't care if earlier commands fail.
- Try to use absolute paths to avoid needing 'cd'. Only use 'cd' if the user explicitly requests it.
- Avoid using bash for: find/grep/cat/head/tail/sed/awk/echo — use the dedicated tools instead.`,
  parameters: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The bash command to execute.',
      },
      description: {
        type: 'string',
        description: 'A short description of what this command does (5-10 words).',
      },
      timeout_ms: {
        type: 'number',
        description: `Timeout in milliseconds. Defaults to ${DEFAULT_TIMEOUT_MS}ms.`,
      },
    },
    required: ['command'],
  },
  async execute(args) {
    const command = args['command'] as string;
    const timeoutMs =
      typeof args['timeout_ms'] === 'number' ? args['timeout_ms'] : DEFAULT_TIMEOUT_MS;

    const result = await runBash(command, timeoutMs);

    if (result.timedOut) {
      return `Command timed out after ${timeoutMs}ms.\n\nPartial stdout:\n${result.stdout}\n\nPartial stderr:\n${result.stderr}`;
    }

    const combined = [
      result.stdout && `STDOUT:\n${result.stdout}`,
      result.stderr && `STDERR:\n${result.stderr}`,
    ]
      .filter(Boolean)
      .join('\n');

    const { text, truncated } = truncate(combined || '(no output)', MAX_OUTPUT_CHARS);

    const exitLine = `Exit code: ${result.exitCode ?? 'unknown'}`;
    const truncatedNote = truncated
      ? `\n\n... (output truncated at ${MAX_OUTPUT_CHARS} characters)`
      : '';

    return `${exitLine}\n\n${text}${truncatedNote}`;
  },
};

export default bash;
