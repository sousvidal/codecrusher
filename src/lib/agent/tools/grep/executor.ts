import { spawn } from 'child_process';
import type { ToolExecutor } from '../types';

type OutputMode = 'content' | 'files_with_matches' | 'count';

const MAX_CONTENT_LINES = 200;
const MAX_FILES = 500;

function runCommand(
  cmd: string,
  args: string[],
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (code) => resolve({ stdout, stderr, exitCode: code }));
  });
}

function buildRgArgs(
  pattern: string,
  searchPath: string,
  outputMode: OutputMode,
  options: {
    include?: string;
    type?: string;
    multiline?: boolean;
    caseSensitive?: boolean;
  },
): string[] {
  const args: string[] = [];

  if (outputMode === 'files_with_matches') {
    args.push('--files-with-matches');
  } else if (outputMode === 'count') {
    args.push('--count');
  } else {
    args.push('--line-number', '--with-filename', '--no-heading', '--color=never');
  }

  if (options.multiline) {
    args.push('--multiline', '--multiline-dotall');
  }

  if (options.include) {
    args.push('--glob', options.include);
  }

  if (options.type) {
    args.push('--type', options.type);
  }

  args.push('--', pattern, searchPath);
  return args;
}

function formatContentOutput(raw: string, pattern: string, searchPath: string): string {
  const lines = raw.trim().split('\n').filter(Boolean);
  if (lines.length === 0) return `No matches found for pattern "${pattern}" in ${searchPath}`;

  const truncated = lines.length > MAX_CONTENT_LINES;
  const displayed = lines.slice(0, MAX_CONTENT_LINES);

  const byFile = new Map<string, string[]>();
  for (const line of displayed) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) {
      byFile.set('', [...(byFile.get('') ?? []), line]);
      continue;
    }
    const file = line.slice(0, colonIdx);
    const rest = line.slice(colonIdx + 1);
    byFile.set(file, [...(byFile.get(file) ?? []), rest]);
  }

  const sections: string[] = [];
  for (const [file, fileLines] of byFile) {
    if (file) {
      sections.push(`${file}:\n${fileLines.map((l) => `  ${l}`).join('\n')}`);
    } else {
      sections.push(fileLines.join('\n'));
    }
  }

  let output = sections.join('\n\n');
  if (truncated) {
    output += `\n\n... (showing ${MAX_CONTENT_LINES} of ${lines.length} matching lines)`;
  }
  return output;
}

function formatFilesOutput(raw: string, pattern: string, searchPath: string): string {
  const files = raw.trim().split('\n').filter(Boolean);
  if (files.length === 0) return `No files matched pattern "${pattern}" in ${searchPath}`;

  const truncated = files.length > MAX_FILES;
  const displayed = files.slice(0, MAX_FILES);

  let output = `${displayed.length} file${displayed.length !== 1 ? 's' : ''} containing "${pattern}":\n${displayed.join('\n')}`;
  if (truncated) {
    output += `\n\n... (showing ${MAX_FILES} of ${files.length} files)`;
  }
  return output;
}

function formatCountOutput(raw: string, pattern: string, searchPath: string): string {
  const lines = raw.trim().split('\n').filter(Boolean);
  if (lines.length === 0) return `No matches found for pattern "${pattern}" in ${searchPath}`;

  let totalMatches = 0;
  const fileLines: string[] = [];
  for (const line of lines) {
    const lastColon = line.lastIndexOf(':');
    if (lastColon !== -1) {
      const count = parseInt(line.slice(lastColon + 1), 10);
      if (!isNaN(count)) {
        totalMatches += count;
        fileLines.push(`${line.slice(0, lastColon)}: ${count} match${count !== 1 ? 'es' : ''}`);
        continue;
      }
    }
    fileLines.push(line);
  }

  return `${totalMatches} total match${totalMatches !== 1 ? 'es' : ''} across ${fileLines.length} file${fileLines.length !== 1 ? 's' : ''}:\n${fileLines.join('\n')}`;
}

const executor: ToolExecutor = {
  async execute(args) {
    const pattern = args['pattern'] as string;
    const searchPath = (args['path'] as string | undefined) ?? process.cwd();
    const include = args['include'] as string | undefined;
    const type = args['type'] as string | undefined;
    const outputMode: OutputMode = (args['output_mode'] as OutputMode | undefined) ?? 'content';
    const multiline = args['multiline'] === 'true' || args['multiline'] === true;

    const rgArgs = buildRgArgs(pattern, searchPath, outputMode, {
      include,
      type,
      multiline,
    });

    const result = await runCommand('rg', rgArgs);

    if (result.exitCode !== 0 && result.exitCode !== 1) {
      const detail = result.stderr.trim();
      return `Search error${detail ? `: ${detail}` : ''}. Check that ripgrep (rg) is installed and the pattern is valid.`;
    }

    if (!result.stdout.trim()) {
      return `No matches found for pattern "${pattern}" in ${searchPath}`;
    }

    if (outputMode === 'files_with_matches') {
      return formatFilesOutput(result.stdout, pattern, searchPath);
    } else if (outputMode === 'count') {
      return formatCountOutput(result.stdout, pattern, searchPath);
    } else {
      return formatContentOutput(result.stdout, pattern, searchPath);
    }
  },
};

export default executor;
