import { spawn } from 'child_process';
import type { ToolDefinition } from '../types.js';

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

  // Output format flags
  if (outputMode === 'files_with_matches') {
    args.push('--files-with-matches');
  } else if (outputMode === 'count') {
    args.push('--count');
  } else {
    // content mode: show line numbers, group by file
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

  // Group lines by file for cleaner output
  const byFile = new Map<string, string[]>();
  for (const line of displayed) {
    // rg format: filepath:linenum:content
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

  // rg count format: filepath:count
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

const grep: ToolDefinition = {
  name: 'grep',
  description: `A powerful search tool built on ripgrep (rg).

Usage:
- ALWAYS use grep for content search tasks. NEVER invoke rg or grep as a bash command.
- Supports full regex syntax (e.g., "log.*Error", "function\\s+\\w+")
- Filter files with the include parameter (e.g., "*.ts", "**/*.tsx") or the type parameter (e.g., "js", "py", "rust")
- Output modes:
  - "content" (default): shows matching lines grouped by file with line numbers
  - "files_with_matches": shows only file paths that contain at least one match
  - "count": shows the number of matches per file
- Use multiline: "true" for cross-line patterns (e.g., matching across function bodies)
- Pattern syntax uses ripgrep: literal braces need escaping (use interface\\{\\} to find interface{} in Go)
- You can call multiple grep tools in parallel if running independent searches`,
  parameters: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'The regex pattern to search for.',
      },
      path: {
        type: 'string',
        description: 'File or directory to search in. Defaults to current working directory.',
      },
      include: {
        type: 'string',
        description: 'Glob pattern to filter files (e.g. "*.ts", "**/*.{ts,tsx}").',
      },
      type: {
        type: 'string',
        description:
          'File type shorthand to filter (e.g. "js", "ts", "py", "rust", "go"). Uses rg\'s built-in type definitions.',
      },
      output_mode: {
        type: 'string',
        description:
          '"content" shows matching lines with line numbers (default), "files_with_matches" shows only file paths, "count" shows match counts per file.',
        enum: ['content', 'files_with_matches', 'count'],
      },
      multiline: {
        type: 'string',
        description:
          'Set to "true" to enable multiline matching where . matches newlines and patterns can span multiple lines.',
        enum: ['true', 'false'],
      },
    },
    required: ['pattern'],
  },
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

    // rg exits with 1 when no matches found (not an error)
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

export default grep;
