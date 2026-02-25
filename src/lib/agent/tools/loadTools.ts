import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import type { ToolDefinition } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function loadTools(): Promise<Map<string, ToolDefinition>> {
  const tools = new Map<string, ToolDefinition>();
  const toolsDir = __dirname;

  const entries = fs.readdirSync(toolsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const entryPath = path.join(toolsDir, entry.name, 'index.js');

    let mod: { default: ToolDefinition };
    try {
      mod = (await import(pathToFileURL(entryPath).href)) as { default: ToolDefinition };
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
