import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { AWS_REGION } from './config.js';
import { BedrockModels } from './models.js';

const client = new BedrockRuntimeClient({ region: AWS_REGION });

function formatSummaries(summaries) {
  return summaries.map(s =>
    `Model: ${s.modelId}
  TTFT (ms):  p50=${s.ttftStats.p50.toFixed(0)}  p90=${s.ttftStats.p90.toFixed(0)}  p99=${s.ttftStats.p99.toFixed(0)}  max=${s.ttftStats.max.toFixed(0)}
  Tokens/s:   p50=${s.tpsStats.p50.toFixed(1)}   p90=${s.tpsStats.p90.toFixed(1)}   p99=${s.tpsStats.p99.toFixed(1)}   max=${s.tpsStats.max.toFixed(1)}`
  ).join('\n\n');
}

export async function generateRecommendation(summaries) {
  const data = formatSummaries(summaries);
  const prompt = `
You are a cloud infrastructure expert. Below are benchmark results for AWS Bedrock \
inference models. Each model was tested with the same prompt across multiple runs. Metrics include \
time to first token (TTFT), output tokens per second (throughput), and E2E latency.

${data}

Based on this data, recommend the top 3 models for best overall performance. Consider the balance of \
time-to-first-token and tokens/second. Name each model explicitly and explain why it \
stands out, referencing actual numbers. Prefer P90 metric over P50. 

After comparison add a section desribing that the models where picked based on their performance metrics, \
but ignoring how verbose their answers were. Explain that verboseless can be controled with prompt engineering \
and refer to the E2E Latency section for add'l information. 

Respond in clean HTML only (no markdown, no code fences). Use <p>, <strong>, <ol>, <li> tags. \
Start with a brief intro paragraph, then an ordered list with one item per recommended model \
(model name in <strong>, followed by explanation), then a short closing paragraph.`;

  const response = await client.send(new ConverseCommand({
    modelId: BedrockModels.ANTHROPIC_CLAUDE_OPUS_4_7,
    messages: [{ role: 'user', content: [{ text: prompt }] }],
  }));

  return response.output.message.content[0].text.trim();
}
