import fs from 'fs/promises';
import path from 'path';

export interface FileConfig {
  model?: string;
  baseUrl?: string;
}

const CONFIG_FILENAME = 'codecrusher.config.json';

export async function loadConfig(): Promise<FileConfig> {
  const configPath = path.join(process.cwd(), CONFIG_FILENAME);

  let raw: string;
  try {
    raw = await fs.readFile(configPath, 'utf-8');
  } catch {
    return {};
  }

  try {
    return JSON.parse(raw) as FileConfig;
  } catch {
    throw new Error(`Invalid JSON in ${CONFIG_FILENAME}: ${configPath}`);
  }
}
