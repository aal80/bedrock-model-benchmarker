import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { BedrockModels } from './models.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Configuration ────────────────────────────────────────────────────────────
export const MODEL_IDS = [
  BedrockModels.AMAZON_NOVA_MICRO,
  BedrockModels.AMAZON_NOVA_LITE,
  BedrockModels.AMAZON_NOVA_2_LITE,

  BedrockModels.ANTHROPIC_CLAUDE_HAIKU_4_5,

  BedrockModels.META_LLAMA4_MAVERICK_17B,
  BedrockModels.META_LLAMA4_SCOUT_17B,
  BedrockModels.META_LLAMA3_3_70B,

  BedrockModels.MISTRAL_SMALL,
  BedrockModels.MINISTRAL_14B_3,
  BedrockModels.MINISTRAL_3B,
  BedrockModels.MINISTRAL_3_8B,
  BedrockModels.MISTRAL_7B_INSTRUCT,

  BedrockModels.OPENAI_GPT_OSS_20B,
  BedrockModels.OPENAI_GPT_OSS_120B,

  BedrockModels.QWEN3_32B,
];

export const PROMPT_FILE = './prompts/default.txt';
export const ITERATIONS = 20;
export const PARALLELISM = 10;
export const AWS_REGION = 'us-east-1';
// ─────────────────────────────────────────────────────────────────────────────

export const ROOT_DIR = __dirname;
export const REPORTS_DIR = join(__dirname, 'reports');
export const AGGREGATE_REPORT_PATH = join(__dirname, 'reports', 'report.html');
