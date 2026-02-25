import fs from 'fs/promises';
import path from 'path';
import type { ToolDefinition } from '../types.js';

interface FileEntry {
  name: string;
  type: 'file' | 'dir' | 'symlink' | 'other';
  size?: number;
  relativePath: string;
}

async function collectEntries(
  dir: string,
  base: string,
  recursive: boolean,
  depth: number = 0,
): Promise<FileEntry[]> {
  if (depth > 10) return [];

  let dirents;
  try {
    dirents = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const entries: FileEntry[] = [];

  for (const dirent of dirents) {
    const fullPath = path.join(dir, dirent.name);
    const relativePath = path.relative(base, fullPath);

    if (dirent.isDirectory()) {
      entries.push({ name: dirent.name, type: 'dir', relativePath });
      if (recursive) {
        const children = await collectEntries(fullPath, base, recursive, depth + 1);
        entries.push(...children);
      }
    } else if (dirent.isSymbolicLink()) {
      entries.push({ name: dirent.name, type: 'symlink', relativePath });
    } else if (dirent.isFile()) {
      let size: number | undefined;
      try {
        const stat = await fs.stat(fullPath);
        size = stat.size;
      } catch {
        // ignore stat errors
      }
      entries.push({ name: dirent.name, type: 'file', size, relativePath });
    } else {
      entries.push({ name: dirent.name, type: 'other', relativePath });
    }
  }

  return entries;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const listFiles: ToolDefinition = {
  name: 'list_files',
  description:
    'List files and directories at a given path, showing file types and sizes. Use recursive to traverse subdirectories.',
  parameters: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Directory path to list. Defaults to current directory (.).',
      },
      recursive: {
        type: 'string',
        description: 'Set to "true" to recursively list all subdirectories.',
        enum: ['true', 'false'],
      },
    },
  },
  async execute(args) {
    const dirPath = (args['path'] as string | undefined) ?? '.';
    const recursive = args['recursive'] === 'true' || args['recursive'] === true;

    let entries: FileEntry[];
    try {
      entries = await collectEntries(dirPath, dirPath, recursive);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error listing directory: ${message}`;
    }

    if (entries.length === 0) {
      return `Directory "${dirPath}" is empty or does not exist.`;
    }

    const lines = entries.map((e) => {
      const icon = e.type === 'dir' ? '📁' : e.type === 'symlink' ? '🔗' : '📄';
      const sizeStr = e.size !== undefined ? ` (${formatSize(e.size)})` : '';
      return `${icon} ${e.relativePath}${sizeStr}`;
    });

    return `Contents of "${dirPath}":\n${lines.join('\n')}`;
  },
};

export default listFiles;
