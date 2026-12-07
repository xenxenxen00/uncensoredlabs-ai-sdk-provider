# @uncensoredlabs/ai-sdk-provider

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Official [Vercel AI SDK](https://ai-sdk.dev/) provider for [UncensoredLabs](https://uncensoredlabs.dev) — a prepaid, zero-retention, no-KYC OpenAI-compatible API (crypto / Monero supported) offering abliterated and standard frontier models.

## Installation

```bash
npm install @uncensoredlabs/ai-sdk-provider ai
```

## Quick Start

Set your API key in the environment:

```bash
export UNCENSOREDLABS_API_KEY="your-api-key"
```

### Generate Text

```ts
import { generateText } from 'ai';
import { uncensoredlabs } from '@uncensoredlabs/ai-sdk-provider';

const { text } = await generateText({
  model: uncensoredlabs('deepseek-v4.1-flash-1017-abliterated'),
  prompt: 'Explain zero-knowledge proofs in three crisp paragraphs.',
});

console.log(text);
```

### Stream Text

```ts
import { streamText } from 'ai';
import { uncensoredlabs } from '@uncensoredlabs/ai-sdk-provider';

const result = streamText({
  model: uncensoredlabs('kimi-k3.1-pro-abliterated'),
  prompt: 'Write a minimalist TypeScript ring buffer implementation.',
});

for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Custom Provider Configuration

```ts
import { createUncensoredLabs } from '@uncensoredlabs/ai-sdk-provider';

const provider = createUncensoredLabs({
  apiKey: process.env.UNCENSOREDLABS_API_KEY,
  baseURL: 'https://uncensoredlabs.dev/v1',
  headers: {
    'X-App-Name': 'my-agent',
  },
});

const model = provider('glm-5.3-abliterated');
```

### Live Model Discovery

Fetch the live verified catalog from `GET https://uncensoredlabs.dev/v1/models` (works anonymously, or with an API key to inspect a key's allowlist):

```ts
import { fetchUncensoredLabsModels } from '@uncensoredlabs/ai-sdk-provider';

const models = await fetchUncensoredLabsModels();
for (const m of models) {
  console.log(m.id, m.context_length, m.pricing);
}
```

## Available Models

| Model ID | Type | Context | Max Output | Capabilities | Pricing (Input / Cached / Output per 1M) |
| --- | --- | ---: | ---: | --- | --- |
| `deepseek-v4.1-flash-fast` | Standard | 1,048,576 | 262,144 | text, streaming, tools, images | $0.01 / $0.002 / $0.08 |
| `deepseek-v4.1-flash-1017-abliterated` | Abliterated | 1,048,576 | 131,072 | text, streaming, tools, images | $0.12 / $0.019 / $0.45 |
| `deepseek-v4.1-flash-abliterated-fast` | Abliterated | 1,048,576 | 65,536 | text, streaming, tools, images | $0.12 / $0.025 / $0.45 |
| `minimax-m3.1-flash` | Standard | 1,048,576 | 512,000 | text, streaming, tools, images | $0.02 / $0.002 / $0.08 |
| `kimi-k3.1-pro` | Standard | 1,048,576 | 131,072 | text, streaming, tools, images | $0.25 / $0.15 / $2.50 |
| `kimi-k3.1-pro-abliterated` | Abliterated | 1,048,576 | 131,072 | text, streaming, tools, images | $1.50 / $0.15 / $3.00 |
| `qwen4-35b-a3b-abliterated` | Abliterated | 1,048,576 | 131,072 | text, streaming, tools, images | $0.03 / $0.003 / $0.12 |
| `glm-5.3-abliterated` | Abliterated | 1,048,576 | 131,072 | text, streaming, tools | $1.00 / $0.15 / $2.00 |
| `glm-5.3-flash-abliterated` | Abliterated | 1,048,576 | 131,072 | text, streaming, tools, images | $0.12 / $0.025 / $0.50 |

## Development

```bash
npm install
npm run typecheck
npm run test
npm run build
```

## License

MIT — see [LICENSE](LICENSE).
