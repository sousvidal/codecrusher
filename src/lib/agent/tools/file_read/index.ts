import fs from 'fs/promises';
import type { ToolDefinition } from '../types.js';

const fileRead: ToolDefinition = {
  name: 'file_read',
  description: `Reads a file from the local filesystem. You can access any file directly by using this tool.

Usage:
- The path parameter should be an absolute path. Relative paths are also accepted.
- By default, reads the entire file. For large files, use offset and limit to read specific line ranges.
- You can optionally specify a line offset and limit (especially handy for long files), but it's recommended to read the whole file by not providing these parameters.
- Lines are returned with line numbers in the format: LINE_NUMBER| content
- If you read a file that exists but is empty, you will receive a message indicating it is empty.
- You can call multiple file_read tools in a single response to read multiple files in parallel.`,
  parameters: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The absolute path to the file to read.',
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

export default fileRead;
