import {
  createOpenAICompatible,
  type OpenAICompatibleProvider,
} from '@ai-sdk/openai-compatible';
import type { LanguageModelV4 } from '@ai-sdk/provider';
import {
  loadApiKey,
  withoutTrailingSlash,
  type FetchFunction,
  type Resolvable,
} from '@ai-sdk/provider-utils';

/**
 * Default UncensoredLabs OpenAI-compatible API base URL.
 */
export const UNCENSOREDLABS_BASE_URL = 'https://uncensoredlabs.dev/v1';

/**
 * Live-verified UncensoredLabs model IDs, plus arbitrary string autocomplete fallback.
 */
export type UncensoredLabsChatModelId =
  | 'deepseek-v4.1-flash-fast'
  | 'deepseek-v4.1-flash-1017-abliterated'
  | 'deepseek-v4.1-flash-abliterated-fast'
  | 'minimax-m3.1-flash'
  | 'kimi-k3.1-pro'
  | 'kimi-k3.1-pro-abliterated'
  | 'qwen4-35b-a3b-abliterated'
  | 'glm-5.3-abliterated'
  | 'glm-5.3-flash-abliterated'
  | (string & {});

/**
 * Per-million-token pricing in integer nano-USD strings (1 USD = 1,000,000,000 nano-USD).
 */
export interface UncensoredLabsModelPricing {
  input_nano_per_million: string;
  cached_nano_per_million: string;
  output_nano_per_million: string;
}

/**
 * Model metadata entry returned by `GET https://uncensoredlabs.dev/v1/models`.
 */
export interface UncensoredLabsModel {
  id: string;
  object: 'model';
  owned_by: string;
  name?: string;
  classification?: 'uncensored' | 'abliterated' | 'standard' | (string & {});
  description?: string;
  context_length: number;
  max_output_tokens: number;
  input_reservation_mode?: 'context' | 'utf8' | (string & {});
  pricing?: UncensoredLabsModelPricing;
  capabilities?: Array<'text' | 'streaming' | 'tools' | 'images' | (string & {})>;
  reasoning_efforts?: Array<
    'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max' | 'ultra' | (string & {})
  >;
  tokens_per_second?: number | null;
  ttft_ms?: number | null;
  uptime?: number | null;
  status?: string;
}

export interface UncensoredLabsModelsResponse {
  object: 'list';
  data: UncensoredLabsModel[];
}

export interface UncensoredLabsProviderSettings {
  /**
   * UncensoredLabs API base URL. Defaults to `https://uncensoredlabs.dev/v1`.
   */
  baseURL?: string;

  /**
   * UncensoredLabs API key (or async resolver).
   * Defaults to the `UNCENSOREDLABS_API_KEY` environment variable.
   */
  apiKey?: Resolvable<string>;

  /**
   * Custom headers to include on every API request.
   */
  headers?: Record<string, string>;

  /**
   * Optional URL query parameters appended to every request.
   */
  queryParams?: Record<string, string>;

  /**
   * Custom fetch implementation (useful for proxies, logging, or unit testing).
   */
  fetch?: FetchFunction;

  /**
   * Provider name identifier. Defaults to `'uncensoredlabs'`.
   */
  name?: string;

  /**
   * Include token usage in streaming responses. Defaults to `true`.
   */
  includeUsage?: boolean;

  /**
   * Enable structured outputs (`response_format: json_schema`). Defaults to `true`.
   */
  supportsStructuredOutputs?: boolean;
}

export interface UncensoredLabsProvider
  extends OpenAICompatibleProvider<UncensoredLabsChatModelId, string, string, string> {
  /**
   * Alias for `chatModel(modelId)` for convenient usage.
   */
  chat(modelId: UncensoredLabsChatModelId): LanguageModelV4;
}

/**
 * Create an UncensoredLabs provider instance for the Vercel AI SDK.
 */
export function createUncensoredLabs(
  options: UncensoredLabsProviderSettings = {},
): UncensoredLabsProvider {
  const baseURL = withoutTrailingSlash(options.baseURL) ?? UNCENSOREDLABS_BASE_URL;
  const hasExplicitAuthHeader = Object.keys(options.headers ?? {}).some(
    (key) => key.toLowerCase() === 'authorization',
  );

  const apiKey: Resolvable<string> | undefined =
    options.apiKey !== undefined
      ? options.apiKey
      : hasExplicitAuthHeader
        ? undefined
        : () =>
            loadApiKey({
              apiKey: undefined,
              environmentVariableName: 'UNCENSOREDLABS_API_KEY',
              description: 'UncensoredLabs',
            });

  const baseProvider = createOpenAICompatible<
    UncensoredLabsChatModelId,
    string,
    string,
    string
  >({
    name: options.name ?? 'uncensoredlabs',
    baseURL,
    apiKey,
    headers: options.headers,
    queryParams: options.queryParams,
    fetch: options.fetch,
    includeUsage: options.includeUsage ?? true,
    supportsStructuredOutputs: options.supportsStructuredOutputs ?? true,
  });

  const provider = Object.assign(
    (modelId: UncensoredLabsChatModelId): LanguageModelV4 => baseProvider(modelId),
    {
      specificationVersion: baseProvider.specificationVersion,
      languageModel: baseProvider.languageModel,
      chatModel: baseProvider.chatModel,
      chat: baseProvider.chatModel,
      completionModel: baseProvider.completionModel,
      embeddingModel: baseProvider.embeddingModel,
      textEmbeddingModel: baseProvider.textEmbeddingModel,
      imageModel: baseProvider.imageModel,
    },
  ) as UncensoredLabsProvider;

  return provider;
}

/**
 * Default UncensoredLabs provider instance using `process.env.UNCENSOREDLABS_API_KEY`.
 */
export const uncensoredlabs: UncensoredLabsProvider = createUncensoredLabs();

export interface FetchUncensoredLabsModelsOptions {
  /**
   * Base URL override. Defaults to `https://uncensoredlabs.dev/v1`.
   */
  baseURL?: string;

  /**
   * Optional API key. Anonymous discovery works without an API key;
   * supplying a key restricts results to that key's model allowlist.
   */
  apiKey?: string;

  /**
   * Optional custom headers.
   */
  headers?: Record<string, string>;

  /**
   * Custom fetch implementation. Defaults to global `fetch`.
   */
  fetch?: typeof globalThis.fetch;

  /**
   * Optional AbortSignal for cancellation / timeout.
   */
  signal?: AbortSignal;
}

/**
 * Fetch the live model catalog from `GET /v1/models`.
 * Works anonymously without an API key, or authenticated to inspect a key's model allowlist.
 */
export async function fetchUncensoredLabsModels(
  options: FetchUncensoredLabsModelsOptions = {},
): Promise<UncensoredLabsModel[]> {
  const baseURL = withoutTrailingSlash(options.baseURL) ?? UNCENSOREDLABS_BASE_URL;
  const fetchImpl = options.fetch ?? globalThis.fetch;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (options.apiKey) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }

  const response = await fetchImpl(`${baseURL}/models`, {
    method: 'GET',
    headers,
    signal: options.signal,
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        detail = errBody.error.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(
      `Failed to fetch UncensoredLabs models (${response.status}): ${detail}`,
    );
  }

  const body = (await response.json()) as UncensoredLabsModelsResponse;
  if (!body || !Array.isArray(body.data)) {
    throw new Error('Unexpected response format from UncensoredLabs /v1/models');
  }

  return body.data;
}
