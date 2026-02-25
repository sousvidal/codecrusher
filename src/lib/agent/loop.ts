import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import chalk from 'chalk';
import { chatCompletion } from './client.js';
import { loadTools } from './tools/loadTools.js';
import { toApiTool } from './tools/types.js';
import {
  printAssistantReply,
  printError,
  printInfo,
  printReasoning,
  printStep,
  printToolCall,
  printToolResult,
  printWelcome,
} from './display.js';
import type { AgentConfig, Message, ToolMessage } from './types.js';

const DEFAULT_SYSTEM_PROMPT =
  'You are a helpful coding assistant. You have access to file system tools to read files, search code, and list directories. Use them when needed to answer questions accurately.';

export async function runAgentLoop(config: AgentConfig): Promise<void> {
  const tools = await loadTools();
  const apiTools = Array.from(tools.values()).map(toApiTool);

  printWelcome(config.model, tools.size);
  printInfo(`tools: ${Array.from(tools.keys()).join(', ')}`);

  const rl = readline.createInterface({ input, output });
  const systemPrompt = config.systemPrompt ?? DEFAULT_SYSTEM_PROMPT;
  const conversationHistory: Message[] = [];

  // Handle Ctrl+C gracefully
  rl.on('SIGINT', () => {
    console.log('\n');
    printInfo('Goodbye!');
    rl.close();
    process.exit(0);
  });

  while (true) {
    let userInput: string;
    try {
      userInput = await rl.question(chalk.bold.blue('You: '));
    } catch {
      break;
    }

    const trimmed = userInput.trim();
    if (!trimmed) continue;
    if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
      printInfo('Goodbye!');
      break;
    }

    conversationHistory.push({ role: 'user', content: trimmed });

    const messages: Message[] = [{ role: 'system', content: systemPrompt }, ...conversationHistory];

    let step = 0;

    // Inner tool-call loop
    while (true) {
      step++;
      printStep(step);

      let result;
      try {
        result = await chatCompletion(config, messages, apiTools);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        printError(message);
        break;
      }

      const { message, reasoning } = result;

      if (reasoning) {
        printReasoning(reasoning);
      }

      // No tool calls -- this is the final reply
      if (!message.tool_calls || message.tool_calls.length === 0) {
        const content = message.content ?? '';
        printAssistantReply(content);
        conversationHistory.push({ role: 'assistant', content });
        break;
      }

      // There are tool calls -- execute each one
      messages.push(message);

      const toolResultMessages: ToolMessage[] = [];

      for (const toolCall of message.tool_calls) {
        printToolCall(toolCall);

        const toolDef = tools.get(toolCall.function.name);
        let toolResult: string;

        if (!toolDef) {
          toolResult = `Error: unknown tool "${toolCall.function.name}"`;
        } else {
          let parsedArgs: Record<string, unknown>;
          try {
            parsedArgs = JSON.parse(toolCall.function.arguments) as Record<string, unknown>;
          } catch {
            parsedArgs = {};
          }

          try {
            toolResult = await toolDef.execute(parsedArgs);
          } catch (err) {
            toolResult = `Error executing tool: ${err instanceof Error ? err.message : String(err)}`;
          }
        }

        printToolResult(toolCall.function.name, toolResult);

        toolResultMessages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: toolResult,
        });
      }

      messages.push(...toolResultMessages);
    }
  }

  rl.close();
}
