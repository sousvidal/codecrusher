import fs from 'fs/promises';
import type { ToolDefinition } from '../types.js';

const fileRead: ToolDefinition = {
  name: 'file_read',
  description:
    'Read the contents of a file. Returns the file content with line numbers prefixed to each line.',
  parameters: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The absolute or relative path to the file to read.',
      },
      offset: {
        type: 'number',
        description: 'Line number to start reading from (1-indexed). Defaults to 1.',
      },
      limit: {
        type: 'number',
        description: 'Maximum number of lines to return. Defaults to all lines.',
      },
    },
    required: ['path'],
  },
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

export default fileRead;
