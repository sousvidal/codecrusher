import type { ApiTool, ToolParameters } from '../types';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: ToolParameters;
}

export interface ToolExecutor {
  execute(args: Record<string, unknown>): Promise<string>;
}

export interface ToolDefinitionWithExecutor extends ToolDefinition, ToolExecutor {}

export function toApiTool(tool: ToolDefinition): ApiTool {
  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  };
}
