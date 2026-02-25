import fs from 'fs/promises';
import path from 'path';
import type { ToolDefinition } from '../types.js';

const fileWrite: ToolDefinition = {
  name: 'file_write',
  description: `Writes content to a file on the local filesystem, creating parent directories as needed.

Usage:
- This tool will overwrite the existing file if one already exists at the path.
- You MUST read the existing file first before overwriting it, to avoid losing content.
- ALWAYS prefer using file_edit to modify existing files. Only use file_write when creating a new file or when a full rewrite is clearly appropriate.
- NEVER proactively create documentation files (*.md) or README files. Only create them if explicitly requested.
- Only use emojis if the user explicitly requests it.`,
  parameters: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The absolute path to the file to write.',
      },
      content: {
        type: 'string',
        description: 'The content to write to the file.',
      },
    },
    required: ['path', 'content'],
  },
  async execute(args) {
    const filePath = args['path'] as string;
    const content = args['content'] as string;

    try {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error creating parent directories: ${message}`;
    }

    try {
      await fs.writeFile(filePath, content, 'utf-8');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error writing file: ${message}`;
    }

    const lineCount = content.split('\n').length;
    return `Successfully wrote ${filePath} (${lineCount} line${lineCount !== 1 ? 's' : ''}).`;
  },
};

export default fileWrite;
