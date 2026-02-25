import type { ToolDefinition } from '../types';

const definition: ToolDefinition = {
  name: 'file_edit',
  description: `Performs exact string replacements in files.

Usage:
- You MUST use file_read to read the file before editing it. Understand the existing code first.
- Preserve the exact indentation (tabs/spaces) as it appears in the file. Never include line number prefixes in old_string or new_string.
- ALWAYS prefer editing existing files. NEVER write new files unless explicitly required.
- The edit will FAIL if old_string is not found in the file.
- The edit will FAIL if old_string matches more than one location, unless replace_all is true. When a match isn't unique, provide a larger surrounding context to make it unique.
- Use replace_all to rename a variable or replace all occurrences of a pattern across the file.
- Only use emojis if the user explicitly requests it.`,
  parameters: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The absolute path to the file to edit.',
      },
      old_string: {
        type: 'string',
        description:
          'The exact text to find and replace. Must match the file content exactly, including all whitespace and indentation.',
      },
      new_string: {
        type: 'string',
        description: 'The text to replace old_string with.',
      },
      replace_all: {
        type: 'string',
        description:
          'Set to "true" to replace all occurrences of old_string. Defaults to "false" (single replacement, fails if not unique).',
        enum: ['true', 'false'],
      },
    },
    required: ['path', 'old_string', 'new_string'],
  },
};

export default definition;
