import fs from 'fs/promises';
import path from 'path';
import type { ToolExecutor } from '../types';

const executor: ToolExecutor = {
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

export default executor;
