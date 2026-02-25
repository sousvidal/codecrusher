import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import chalk from 'chalk';
import { chatCompletion } from './client';
import { loadTools } from './tools/loadTools';
import { toApiTool } from './tools/types';
import {
  printAssistantReply,
  printError,
  printInfo,
  printReasoning,
  printStep,
  printToolCall,
  printToolResult,
  printWelcome,
} from './display';
import type { AgentConfig, Message, ToolMessage } from './types';
import { SYSTEM_PROMPT } from './systemPrompt';

export async function runAgentLoop(config: AgentConfig): Promise<void> {
  const tools = await loadTools();
  const apiTools = Array.from(tools.values()).map(toApiTool);

  printWelcome(config.model, tools.size);
  printInfo(`tools: ${Array.from(tools.keys()).join(', ')}`);

  const rl = readline.createInterface({ input, output });
  const systemPrompt = config.systemPrompt ?? SYSTEM_PROMPT;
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
      conversationHistory.push(message);

      const toolResultMessages: ToolMessage[] = await Promise.all(
        message.tool_calls.map(async (toolCall) => {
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

          return {
            role: 'tool' as const,
            tool_call_id: toolCall.id,
            content: toolResult,
          };
        }),
      );

      messages.push(...toolResultMessages);
      conversationHistory.push(...toolResultMessages);
    }
  }

  rl.close();
}
