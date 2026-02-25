import type { ApiTool, ToolParameters } from '../types.js';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: ToolParameters;
  execute(args: Record<string, unknown>): Promise<string>;
}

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
