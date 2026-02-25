import fs from 'fs/promises';
import path from 'path';
import { minimatch } from 'minimatch';
import type { ToolDefinition } from '../types.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  'coverage',
  '.cache',
  '__pycache__',
  '.venv',
  'venv',
]);

interface FileEntry {
  absPath: string;
  mtimeMs: number;
}

async function walk(dir: string, entries: FileEntry[], depth: number = 0): Promise<void> {
  if (depth > 20) return;

  let dirents;
  try {
    dirents = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  await Promise.all(
    dirents.map(async (dirent) => {
      if (dirent.isDirectory()) {
        if (IGNORED_DIRS.has(dirent.name)) return;
        await walk(path.join(dir, dirent.name), entries, depth + 1);
      } else if (dirent.isFile() || dirent.isSymbolicLink()) {
        const absPath = path.join(dir, dirent.name);
        let mtimeMs = 0;
        try {
          const stat = await fs.stat(absPath);
          mtimeMs = stat.mtimeMs;
        } catch {
          // use default 0
        }
        entries.push({ absPath, mtimeMs });
      }
    }),
  );
}

function normalizePattern(pattern: string): string {
  // If pattern doesn't start with **/ and doesn't contain a path separator,
  // prepend **/ to make it recursive by default (like Claude Code's glob).
  if (!pattern.startsWith('**/') && !pattern.includes('/')) {
    return `**/${pattern}`;
  }
  return pattern;
}

const glob: ToolDefinition = {
  name: 'glob',
  description: `Fast file pattern matching tool that works with any codebase size.

- Supports glob patterns like "**/*.js", "src/**/*.ts", or "*.json"
- Patterns not starting with "**/" are automatically treated as recursive (e.g. "*.ts" becomes "**/*.ts")
- Returns matching file paths sorted by modification time (most recently modified first)
- Use this tool when you need to find files by name patterns
- Automatically ignores node_modules, .git, dist, build, and other common non-source directories
- You can call multiple glob tools in a single response in parallel if searching for multiple patterns`,
  parameters: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description:
          'Glob pattern to match files against. Examples: "**/*.ts", "src/**/*.test.js", "*.json".',
      },
      path: {
        type: 'string',
        description:
          'Root directory to search in. Defaults to the current working directory if not provided.',
      },
    },
    required: ['pattern'],
  },
  async execute(args) {
    const pattern = args['pattern'] as string;
    const rootPath = (args['path'] as string | undefined) ?? process.cwd();

    const normalizedPattern = normalizePattern(pattern);

    const allEntries: FileEntry[] = [];
    await walk(rootPath, allEntries);

    const matched = allEntries.filter((entry) => {
      const relPath = path.relative(rootPath, entry.absPath);
      // Normalize path separators for cross-platform matching
      const posixRel = relPath.split(path.sep).join('/');
      return minimatch(posixRel, normalizedPattern, { dot: true });
    });

    if (matched.length === 0) {
      return `No files matched pattern "${pattern}" in ${rootPath}`;
    }

    // Sort by modification time, most recent first
    matched.sort((a, b) => b.mtimeMs - a.mtimeMs);

    const lines = matched.map((entry) => path.relative(rootPath, entry.absPath));
    return `${matched.length} file${matched.length !== 1 ? 's' : ''} matched "${pattern}":\n${lines.join('\n')}`;
  },
};

export default glob;
