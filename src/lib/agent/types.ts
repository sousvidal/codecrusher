export interface AgentConfig {
  model: string;
  apiKey: string;
  baseUrl: string;
  systemPrompt?: string;
}

export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';

export interface SystemMessage {
  role: 'system';
  content: string;
}

export interface UserMessage {
  role: 'user';
  content: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface AssistantMessage {
  role: 'assistant';
  content: string | null;
  reasoning?: string;
  reasoning_content?: string;
  tool_calls?: ToolCall[];
}

export interface ToolMessage {
  role: 'tool';
  tool_call_id: string;
  content: string;
}

export type Message = SystemMessage | UserMessage | AssistantMessage | ToolMessage;

export interface ToolParameterSchema {
  type: string;
  description?: string;
  enum?: string[];
}

export interface ToolParameters {
  type: 'object';
  properties: Record<string, ToolParameterSchema>;
  required?: string[];
}

export interface ApiTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: ToolParameters;
  };
}

export interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  tools?: ApiTool[];
  tool_choice?: 'auto' | 'none' | 'required';
  include_reasoning?: boolean;
}

export interface ChatCompletionResponse {
  id: string;
  choices: Array<{
    message: AssistantMessage;
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
