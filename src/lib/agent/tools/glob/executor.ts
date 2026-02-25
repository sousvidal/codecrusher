import fs from 'fs/promises';
import path from 'path';
import { minimatch } from 'minimatch';
import type { ToolExecutor } from '../types';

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
  if (!pattern.startsWith('**/') && !pattern.includes('/')) {
    return `**/${pattern}`;
  }
  return pattern;
}

const executor: ToolExecutor = {
  async execute(args) {
    const pattern = args['pattern'] as string;
    const rootPath = (args['path'] as string | undefined) ?? process.cwd();

    const normalizedPattern = normalizePattern(pattern);

    const allEntries: FileEntry[] = [];
    await walk(rootPath, allEntries);

    const matched = allEntries.filter((entry) => {
      const relPath = path.relative(rootPath, entry.absPath);
      const posixRel = relPath.split(path.sep).join('/');
      return minimatch(posixRel, normalizedPattern, { dot: true });
    });

    if (matched.length === 0) {
      return `No files matched pattern "${pattern}" in ${rootPath}`;
    }

    matched.sort((a, b) => b.mtimeMs - a.mtimeMs);

    const lines = matched.map((entry) => path.relative(rootPath, entry.absPath));
    return `${matched.length} file${matched.length !== 1 ? 's' : ''} matched "${pattern}":\n${lines.join('\n')}`;
  },
};

export default executor;
