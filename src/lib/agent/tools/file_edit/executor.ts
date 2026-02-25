import fs from 'fs/promises';
import type { ToolExecutor } from '../types';

const executor: ToolExecutor = {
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

export default executor;
