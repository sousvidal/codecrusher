import { spawn } from 'child_process';
import type { ToolExecutor } from '../types';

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

const executor: ToolExecutor = {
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

export default executor;
