import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { Command } from 'commander';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function loadCommands(program: Command): Promise<void> {
  const commandsDir = path.join(__dirname, '..', 'commands');

  if (!fs.existsSync(commandsDir)) return;

  const entries = fs.readdirSync(commandsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const entryPath = path.join(commandsDir, entry.name, 'index.js');
    const mod = await import(pathToFileURL(entryPath).href);

    if (mod.default instanceof Command) {
      program.addCommand(mod.default);
    }
  }
}
