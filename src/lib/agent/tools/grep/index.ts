import { spawn } from 'child_process';
import type { ToolDefinition } from '../types.js';

const MAX_LINES = 100;

function runCommand(cmd: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', () => resolve({ stdout, stderr }));
  });
}

const grep: ToolDefinition = {
  name: 'grep',
  description:
    'Search for a pattern in files using ripgrep (rg) or grep. Returns matching lines with file paths and line numbers.',
  parameters: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'The search pattern (regular expression).',
      },
      path: {
        type: 'string',
        description: 'Directory or file path to search in. Defaults to current directory (.).',
      },
      include: {
        type: 'string',
        description: 'Glob pattern to filter files (e.g. "*.ts", "*.{ts,tsx}").',
      },
    },
    required: ['pattern'],
  },
  async execute(args) {
    const pattern = args['pattern'] as string;
    const searchPath = (args['path'] as string | undefined) ?? '.';
    const include = args['include'] as string | undefined;

    let result: { stdout: string; stderr: string };
    let usedCommand: string;

    // Try rg first, fall back to grep
    try {
      const rgArgs = ['--line-number', '--no-heading', '--color=never', pattern, searchPath];
      if (include) rgArgs.splice(0, 0, '--glob', include);
      result = await runCommand('rg', rgArgs);
      usedCommand = 'rg';
    } catch {
      const grepArgs = ['-rn', '--color=never'];
      if (include) grepArgs.push('--include', include);
      grepArgs.push(pattern, searchPath);
      result = await runCommand('grep', grepArgs);
      usedCommand = 'grep';
    }

    if (!result.stdout.trim()) {
      return `No matches found for pattern "${pattern}" in ${searchPath}`;
    }

    const lines = result.stdout.trim().split('\n');
    const truncated = lines.length > MAX_LINES;
    const displayed = lines.slice(0, MAX_LINES);

    let output = `Matches for "${pattern}" in ${searchPath} (using ${usedCommand}):\n`;
    output += displayed.join('\n');
    if (truncated) {
      output += `\n\n... (${lines.length - MAX_LINES} more lines truncated)`;
    }
    return output;
  },
};

export default grep;
