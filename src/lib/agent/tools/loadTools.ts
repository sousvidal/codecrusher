import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import type { ToolDefinitionWithExecutor } from './types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function loadTools(): Promise<Map<string, ToolDefinitionWithExecutor>> {
  const tools = new Map<string, ToolDefinitionWithExecutor>();
  const toolsDir = __dirname;

  const entries = fs.readdirSync(toolsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const entryPath = path.join(toolsDir, entry.name, 'index.js');

    let mod: { default: ToolDefinitionWithExecutor };
    try {
      mod = (await import(pathToFileURL(entryPath).href)) as {
        default: ToolDefinitionWithExecutor;
      };
    } catch {
      continue;
    }

    const tool = mod.default;

    if (tool && typeof tool.name === 'string' && typeof tool.execute === 'function') {
      tools.set(tool.name, tool);
    }
  }

  return tools;
}
