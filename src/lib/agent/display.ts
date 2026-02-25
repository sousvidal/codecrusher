import chalk from 'chalk';
import type { ToolCall } from './types.js';

const MAX_TOOL_RESULT_LINES = 30;

export function printWelcome(model: string, toolCount: number): void {
  console.log('');
  console.log(chalk.bold('codecrusher') + chalk.dim('  ·  ' + model));
  console.log(chalk.dim(`${toolCount} tool(s) available  ·  type "exit" to quit`));
  console.log('');
}

export function printStep(_step: number): void {
  // intentionally empty -- steps are implicit from the flow
}

export function printReasoning(reasoning: string): void {
  console.log('');
  console.log(chalk.dim.italic('thinking...'));
  const lines = reasoning.trim().split('\n');
  for (const line of lines) {
    console.log(chalk.dim.italic(`  ${line}`));
  }
  console.log('');
}

export function printToolCall(toolCall: ToolCall): void {
  let parsedArgs: Record<string, unknown>;
  try {
    parsedArgs = JSON.parse(toolCall.function.arguments) as Record<string, unknown>;
  } catch {
    parsedArgs = {};
  }

  // Show args as a compact inline list: key=value key=value
  const argStr = Object.entries(parsedArgs)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join('  ');

  console.log(
    chalk.dim('⟩ ') + chalk.cyan(toolCall.function.name) + (argStr ? chalk.dim('  ' + argStr) : ''),
  );
}

export function printToolResult(_toolName: string, result: string): void {
  const lines = result.split('\n');
  const truncated = lines.length > MAX_TOOL_RESULT_LINES;
  const displayed = lines.slice(0, MAX_TOOL_RESULT_LINES);

  for (const line of displayed) {
    console.log(chalk.dim('  ' + line));
  }
  if (truncated) {
    console.log(chalk.dim(`  … ${lines.length - MAX_TOOL_RESULT_LINES} more lines`));
  }
  console.log('');
}

export function printAssistantReply(content: string): void {
  console.log('');
  console.log(chalk.bold.hex('#FF8C00')('Crusher: ') + content);
  console.log('');
}

export function printError(message: string): void {
  console.error(chalk.red('error: ') + message);
  console.error('');
}

export function printInfo(message: string): void {
  console.log(chalk.dim(message));
}
