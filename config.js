import { dirname, join, basename } from 'path';
import { fileURLToPath } from 'url';
import { BedrockModels } from './models.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Configuration ────────────────────────────────────────────────────────────
export const MODEL_IDS = [
  BedrockModels.MINISTRAL_3B,
  BedrockModels.MINISTRAL_3_8B,

  BedrockModels.AMAZON_NOVA_MICRO,
  BedrockModels.AMAZON_NOVA_LITE,
  BedrockModels.AMAZON_NOVA_2_LITE,

  BedrockModels.META_LLAMA4_MAVERICK_17B,
  BedrockModels.META_LLAMA4_SCOUT_17B,

  BedrockModels.QWEN3_32B,
];

export const PROMPT_FILE = './prompts/default.txt';
export const ITERATIONS = 10;
export const PARALLELISM = 5;
export const AWS_REGION = 'us-east-1';
// ─────────────────────────────────────────────────────────────────────────────

export const ROOT_DIR = __dirname;
export const REPORTS_DIR = join(__dirname, 'reports');
const reportBaseName = basename(PROMPT_FILE, '.txt');
export const AGGREGATE_REPORT_PATH = join(__dirname, 'reports', `${reportBaseName}.html`);
export const AGGREGATE_PDF_PATH = join(__dirname, 'reports', `${reportBaseName}.pdf`);
