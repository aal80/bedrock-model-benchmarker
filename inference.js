import { BedrockRuntimeClient, ConverseStreamCommand } from '@aws-sdk/client-bedrock-runtime';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AWS_REGION, ROOT_DIR, PARALLELISM, ITERATIONS } from './config.js';
import { fmt } from './stats.js';

const TIMEOUT = 20_000;

const client = new BedrockRuntimeClient({
  region: AWS_REGION,
  requestHandler: new NodeHttpHandler({ requestTimeout: TIMEOUT, throwOnRequestTimeout: true }),
});

export function loadPrompt(filePath) {
  return readFileSync(join(ROOT_DIR, filePath), 'utf-8').trim();
}

export async function runInference(prompt, modelId) {
  const command = new ConverseStreamCommand({
    modelId,
    messages: [{ role: 'user', content: [{ text: prompt }] }],
  });

  const startTime = performance.now();
  let firstTokenTime = null;
  let outputTokens = 0;
  let fullText = '';

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);

  try {
    const response = await client.send(command, { abortSignal: abort.signal });

    for await (const event of response.stream) {
      if (event.contentBlockDelta?.delta?.text) {
        if (firstTokenTime === null) {
          firstTokenTime = performance.now() - startTime;
        }
        fullText += event.contentBlockDelta.delta.text;
      }
      if (event.metadata?.usage) {
        outputTokens = event.metadata.usage.outputTokens ?? 0;
      }
    }
  } finally {
    clearTimeout(timer);
  }

  const e2eLatency = performance.now() - startTime;
  const tokensPerSecond = outputTokens / (e2eLatency / 1000);

  return {
    e2eLatency,
    firstTokenTime: firstTokenTime ?? e2eLatency,
    outputTokens,
    tokensPerSecond,
    text: fullText,
  };
}

async function runBatch(prompt, modelId, batchSize, batchIndex, totalIterations) {
  const promises = Array.from({ length: batchSize }, async (_, i) => {
    const iteration = batchIndex * batchSize + i + 1;
    try {
      const result = await runInference(prompt, modelId);
      console.log(`  [${iteration}/${totalIterations}] OK — e2e=${fmt(result.e2eLatency)} ttft=${fmt(result.firstTokenTime)} tokens=${result.outputTokens}`);
      return { ok: true, ...result };
    } catch (err) {
      console.error(`  [${iteration}/${totalIterations}] ERROR — ${err.message}`);
      return { ok: false, error: err.message };
    }
  });
  return Promise.all(promises);
}

export async function benchmarkModel(modelId, prompt, modelIndex, totalModels) {
  console.log(`\n${'═'.repeat(50)}`);
  console.log(`Model ${modelIndex + 1}/${totalModels}: ${modelId}`);
  console.log(`${'═'.repeat(50)}`);

  const allResults = [];
  const batches = Math.ceil(ITERATIONS / PARALLELISM);

  for (let b = 0; b < batches; b++) {
    const remaining = ITERATIONS - b * PARALLELISM;
    const batchSize = Math.min(PARALLELISM, remaining);
    console.log(`Batch ${b + 1}/${batches} (${batchSize} threads, model: ${modelId}, ${modelIndex + 1}/${totalModels} models):`);
    const results = await runBatch(prompt, modelId, batchSize, b, ITERATIONS);
    allResults.push(...results);
    
    // Cooldown
    if (b < batches - 1) await new Promise(r => setTimeout(r, 1000));
  }

  return allResults;
}
