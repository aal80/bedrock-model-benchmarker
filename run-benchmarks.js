import { MODEL_IDS, PROMPT_FILE, ITERATIONS, PARALLELISM, AWS_REGION } from './config.js';
import { loadPrompt, benchmarkModel } from './inference.js';
import { prepareReportsDir, writeModelData } from './reporter.js';

async function main() {
  const prompt = loadPrompt(PROMPT_FILE);
  const generatedAt = new Date().toISOString();

  console.log('Bedrock Model Benchmarker');
  console.log('─────────────────────────────────────────');
  console.log(`Models:      ${MODEL_IDS.length}`);
  MODEL_IDS.forEach((id, i) => console.log(`  ${i + 1}. ${id}`));
  console.log(`Prompt file: ${PROMPT_FILE}`);
  console.log(`Prompt length: ${prompt.length}`);
  console.log(`Iterations:  ${ITERATIONS} per model`);
  console.log(`Parallelism: ${PARALLELISM}`);
  console.log(`Region:      ${AWS_REGION}`);
  console.log('─────────────────────────────────────────');

  prepareReportsDir();

  for (let i = 0; i < MODEL_IDS.length; i++) {
    const modelId = MODEL_IDS[i];
    const results = await benchmarkModel(modelId, prompt, i, MODEL_IDS.length);
    writeModelData(modelId, prompt, results, generatedAt);
  }

  console.log(`\n${'═'.repeat(50)}`);
  console.log('All models complete. Run "npm run build-reports" to generate reports.');
  console.log(`${'═'.repeat(50)}\n`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
