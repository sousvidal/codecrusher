import type {
  AgentConfig,
  ApiTool,
  AssistantMessage,
  ChatCompletionRequest,
  ChatCompletionResponse,
  Message,
} from './types.js';

export interface CompletionResult {
  message: AssistantMessage;
  reasoning?: string;
}

export async function chatCompletion(
  config: AgentConfig,
  messages: Message[],
  tools: ApiTool[],
): Promise<CompletionResult> {
  const url = `${config.baseUrl}/chat/completions`;

  const body: ChatCompletionRequest = {
    model: config.model,
    messages,
    include_reasoning: true,
  };

  if (tools.length > 0) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
      'HTTP-Referer': 'https://github.com/codecrusher',
      'X-Title': 'codecrusher',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const choice = data.choices[0];

  if (!choice) {
    throw new Error('No choices returned from API');
  }

  const msg = choice.message;
  const reasoning = msg.reasoning ?? msg.reasoning_content;

  return {
    message: msg,
    reasoning: reasoning || undefined,
  };
}
