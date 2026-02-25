import { Command } from 'commander';
import { runAgentLoop } from '../../lib/agent/loop.js';
import { loadConfig } from '../../lib/loadConfig.js';
import type { AgentConfig } from '../../lib/agent/types.js';

export default new Command('agent')
  .description('Start an interactive AI agent loop powered by OpenRouter')
  .option('-m, --model <model>', 'Model to use (overrides codecrusher.config.json)')
  .option('-k, --api-key <key>', 'OpenRouter API key (or set OPENROUTER_API_KEY env var)')
  .option('-u, --base-url <url>', 'OpenRouter base URL (overrides codecrusher.config.json)')
  .option('-s, --system-prompt <prompt>', 'Override the default system prompt')
  .action(
    async (options: {
      model?: string;
      apiKey?: string;
      baseUrl?: string;
      systemPrompt?: string;
    }) => {
      const apiKey = options.apiKey ?? process.env['OPENROUTER_API_KEY'];

      if (!apiKey) {
        console.error(
          'Error: OpenRouter API key is required. Use --api-key or set OPENROUTER_API_KEY.',
        );
        process.exit(1);
      }

      let fileConfig;
      try {
        fileConfig = await loadConfig();
      } catch (err) {
        console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
        process.exit(1);
      }

      const config: AgentConfig = {
        model: options.model ?? fileConfig.model ?? 'minimax/minimax-m2.5',
        apiKey,
        baseUrl: options.baseUrl ?? fileConfig.baseUrl ?? 'https://openrouter.ai/api/v1',
        systemPrompt: options.systemPrompt,
      };

      await runAgentLoop(config);
    },
  );
