import type { ToolDefinition } from '../types';

const DEFAULT_TIMEOUT_MS = 30_000;

const definition: ToolDefinition = {
  name: 'bash',
  description: `Executes a given bash command in the user's shell. Working directory persists between commands via absolute paths; shell state does not.

IMPORTANT: This tool is for terminal operations like git, npm, docker, package managers, running tests, build commands, etc. DO NOT use it for file operations (reading, writing, editing, searching, finding files) — use the specialized tools (file_read, file_edit, file_write, glob, grep) instead.

Before executing:
1. If the command will create new directories or files, first verify the parent directory exists.
2. Always quote file paths that contain spaces with double quotes.
3. Write a clear, concise description of what the command does (5-10 words for simple commands; more context for complex piped or obscure commands).

Usage notes:
- The command argument is required.
- You can specify an optional timeout in milliseconds (up to ${DEFAULT_TIMEOUT_MS}ms). Default timeout is ${DEFAULT_TIMEOUT_MS}ms.
- When issuing multiple independent commands, make multiple bash tool calls in parallel. Chain dependent commands with '&&'.
- Use ';' only when you need sequential execution but don't care if earlier commands fail.
- Try to use absolute paths to avoid needing 'cd'. Only use 'cd' if the user explicitly requests it.
- Avoid using bash for: find/grep/cat/head/tail/sed/awk/echo — use the dedicated tools instead.`,
  parameters: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The bash command to execute.',
      },
      description: {
        type: 'string',
        description: 'A short description of what this command does (5-10 words).',
      },
      timeout_ms: {
        type: 'number',
        description: `Timeout in milliseconds. Defaults to ${DEFAULT_TIMEOUT_MS}ms.`,
      },
    },
    required: ['command'],
  },
};

export default definition;
