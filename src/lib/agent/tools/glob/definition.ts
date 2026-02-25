import type { ToolDefinition } from '../types';

const definition: ToolDefinition = {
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
};

export default definition;
