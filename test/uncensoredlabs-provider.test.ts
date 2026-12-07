import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  UNCENSOREDLABS_BASE_URL,
  createUncensoredLabs,
  fetchUncensoredLabsModels,
  uncensoredlabs,
  type UncensoredLabsChatModelId,
} from '../src/index.js';

function createMockChatResponse(content = 'Hello from UncensoredLabs') {
  return new Response(
    JSON.stringify({
      id: 'chatcmpl-test-1',
      object: 'chat.completion',
      created: 1765000000,
      model: 'deepseek-v4.1-flash-1017-abliterated',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content,
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 12,
        completion_tokens: 7,
        total_tokens: 19,
      },
    }),
    {
      status: 200,
      headers: { 'content-type': 'application/json' },
    },
  );
}

describe('@uncensoredlabs/ai-sdk-provider', () => {
  const originalKey = process.env.UNCENSOREDLABS_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.UNCENSOREDLABS_API_KEY;
    } else {
      process.env.UNCENSOREDLABS_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('creates language models with default provider metadata', () => {
    const modelId: UncensoredLabsChatModelId = 'deepseek-v4.1-flash-1017-abliterated';
    const model = uncensoredlabs(modelId);
    expect(model.specificationVersion).toBe('v4');
    expect(model.provider).toBe('uncensoredlabs.chat');
    expect(model.modelId).toBe(modelId);

    const chatAlias = uncensoredlabs.chat('glm-5.3-abliterated');
    expect(chatAlias.modelId).toBe('glm-5.3-abliterated');
    expect(chatAlias.provider).toBe('uncensoredlabs.chat');
  });

  it('sends requests to the default baseURL with Authorization and custom headers', async () => {
    let capturedUrl = '';
    let capturedHeaders: Record<string, string> = {};
    let capturedBody = '';

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = typeof input === 'string' ? input : input.toString();
      capturedHeaders = Object.fromEntries(new Headers(init?.headers).entries());
      capturedBody = String(init?.body ?? '');
      return createMockChatResponse('Abliterated response');
    };

    const provider = createUncensoredLabs({
      apiKey: 'ul_test_key_123',
      headers: {
        'X-Custom-Client': 'my-app/1.0',
      },
      fetch: mockFetch,
    });

    const model = provider('deepseek-v4.1-flash-1017-abliterated');
    const result = await model.doGenerate({
      prompt: [
        {
          role: 'user',
          content: [{ type: 'text', text: 'Hi' }],
        },
      ],
    });

    expect(capturedUrl).toBe(`${UNCENSOREDLABS_BASE_URL}/chat/completions`);
    expect(capturedHeaders.authorization).toBe('Bearer ul_test_key_123');
    expect(capturedHeaders['x-custom-client']).toBe('my-app/1.0');
    expect(JSON.parse(capturedBody).model).toBe('deepseek-v4.1-flash-1017-abliterated');
    expect(result.content).toEqual([{ type: 'text', text: 'Abliterated response' }]);
  });

  it('reads UNCENSOREDLABS_API_KEY lazily from process.env when apiKey is omitted', async () => {
    process.env.UNCENSOREDLABS_API_KEY = 'ul_env_key_999';
    let authHeader = '';

    const provider = createUncensoredLabs({
      baseURL: 'https://custom.uncensoredlabs.dev/v1/',
      fetch: async (input, init) => {
        const url = typeof input === 'string' ? input : input.toString();
        expect(url).toBe('https://custom.uncensoredlabs.dev/v1/chat/completions');
        authHeader = new Headers(init?.headers).get('authorization') ?? '';
        return createMockChatResponse();
      },
    });

    await provider('kimi-k3.1-pro-abliterated').doGenerate({
      prompt: [{ role: 'user', content: [{ type: 'text', text: 'Ping' }] }],
    });

    expect(authHeader).toBe('Bearer ul_env_key_999');
  });

  it('fetches models via fetchUncensoredLabsModels anonymously and with an API key', async () => {
    const requests: Array<{ url: string; auth: string | null }> = [];
    const sampleModels = [
      {
        id: 'deepseek-v4.1-flash-1017-abliterated',
        object: 'model',
        owned_by: 'DeepSeek',
        name: 'DeepSeek V4.1 Flash 1017 Abliterated',
        classification: 'abliterated',
        context_length: 1048576,
        max_output_tokens: 131072,
        pricing: {
          input_nano_per_million: '120000000',
          cached_nano_per_million: '19000000',
          output_nano_per_million: '450000000',
        },
        capabilities: ['text', 'streaming', 'tools', 'images'],
        reasoning_efforts: ['none', 'low', 'high', 'max'],
        status: 'available',
      },
    ];

    const mockFetch: typeof fetch = async (input, init) => {
      requests.push({
        url: typeof input === 'string' ? input : input.toString(),
        auth: new Headers(init?.headers).get('authorization'),
      });
      return new Response(JSON.stringify({ object: 'list', data: sampleModels }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const anonModels = await fetchUncensoredLabsModels({ fetch: mockFetch });
    expect(anonModels).toHaveLength(1);
    expect(anonModels[0].id).toBe('deepseek-v4.1-flash-1017-abliterated');
    expect(requests[0]).toEqual({
      url: 'https://uncensoredlabs.dev/v1/models',
      auth: null,
    });

    await fetchUncensoredLabsModels({
      apiKey: 'ul_secret',
      baseURL: 'https://staging.uncensoredlabs.dev/v1/',
      fetch: mockFetch,
    });
    expect(requests[1]).toEqual({
      url: 'https://staging.uncensoredlabs.dev/v1/models',
      auth: 'Bearer ul_secret',
    });
  });

  it('throws a clear error when fetchUncensoredLabsModels receives an API error', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          error: {
            message: 'Invalid API key',
            type: 'authentication_error',
            code: 'invalid_api_key',
          },
        }),
        { status: 401, headers: { 'content-type': 'application/json' } },
      );

    await expect(
      fetchUncensoredLabsModels({ apiKey: 'bad', fetch: mockFetch }),
    ).rejects.toThrow('Failed to fetch UncensoredLabs models (401): Invalid API key');
  });
});
