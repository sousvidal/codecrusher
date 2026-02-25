import fs from 'fs/promises';
import type { ToolDefinition } from '../types.js';

const fileEdit: ToolDefinition = {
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
  async execute(args) {
    const filePath = args['path'] as string;
    const oldString = args['old_string'] as string;
    const newString = args['new_string'] as string;
    const replaceAll = args['replace_all'] === 'true' || args['replace_all'] === true;

    let content: string;
    try {
      content = await fs.readFile(filePath, 'utf-8');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error reading file: ${message}`;
    }

    if (!content.includes(oldString)) {
      return `Error: old_string not found in ${filePath}. The text must match exactly, including whitespace and indentation.`;
    }

    if (!replaceAll) {
      const firstIndex = content.indexOf(oldString);
      const lastIndex = content.lastIndexOf(oldString);
      if (firstIndex !== lastIndex) {
        const count = content.split(oldString).length - 1;
        return `Error: old_string matches ${count} locations in ${filePath}. Provide more surrounding context to make it unique, or set replace_all to "true" to replace all occurrences.`;
      }
    }

    const updated = replaceAll
      ? content.split(oldString).join(newString)
      : content.replace(oldString, newString);

    try {
      await fs.writeFile(filePath, updated, 'utf-8');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return `Error writing file: ${message}`;
    }

    const replacements = replaceAll ? content.split(oldString).length - 1 : 1;
    return `Successfully edited ${filePath} (${replacements} replacement${replacements !== 1 ? 's' : ''}).`;
  },
};

export default fileEdit;
