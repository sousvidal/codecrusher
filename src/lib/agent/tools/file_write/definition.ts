import type { ToolDefinition } from '../types';

const definition: ToolDefinition = {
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
};

export default definition;
