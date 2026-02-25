import type { ToolDefinition } from '../types';

const definition: ToolDefinition = {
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
- Use multiline: "true" for cross-line patterns (e.g. matching across function bodies)
- Pattern syntax uses ripgrep: literal braces need escaping (use interface\\{\\} to find interface{} in Go)
- You can call multiple grep tools in a single response for running independent searches`,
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
};

export default definition;
