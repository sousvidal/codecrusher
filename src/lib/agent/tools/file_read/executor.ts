import fs from 'fs/promises';
import type { ToolExecutor } from '../types';

const executor: ToolExecutor = {
  async execute(args) {
    const filePath = args['path'] as string;
    const offset = typeof args['offset'] === 'number' ? args['offset'] : 1;
    const limit = typeof args['limit'] === 'number' ? args['limit'] : undefined;

    let content: string;
    try {
      content = await fs.readFile(filePath, 'utf-8');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error reading file: ${message}`;
    }

    if (content === '') {
      return `File is empty: ${filePath}`;
    }

    const lines = content.split('\n');
    const startIndex = Math.max(0, offset - 1);
    const endIndex = limit !== undefined ? startIndex + limit : lines.length;
    const selectedLines = lines.slice(startIndex, endIndex);

    const totalLines = lines.length;
    const header = `File: ${filePath} (${totalLines} lines total, showing ${startIndex + 1}-${Math.min(endIndex, totalLines)})\n`;

    const numbered = selectedLines
      .map((line, i) => `${String(startIndex + i + 1).padStart(6)}| ${line}`)
      .join('\n');

    return header + numbered;
  },
};

export default executor;
