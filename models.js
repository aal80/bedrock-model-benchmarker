// Standard Bedrock model IDs, sourced from AWS documentation (2026-04-28).
// Organised by provider; use the bedrock-runtime model ID in all cases.

export const BedrockModels = {

  // ── Amazon Nova ──────────────────────────────────────────────────────────
  AMAZON_NOVA_2_LITE:    'us.amazon.nova-2-lite-v1:0',
  AMAZON_NOVA_PREMIER:   'amazon.nova-premier-v1:0',
  AMAZON_NOVA_PRO:       'amazon.nova-pro-v1:0',
  AMAZON_NOVA_LITE:      'amazon.nova-lite-v1:0',
  AMAZON_NOVA_MICRO:     'amazon.nova-micro-v1:0',

  // ── Anthropic Claude ─────────────────────────────────────────────────────
  // Claude 4.x
  ANTHROPIC_CLAUDE_OPUS_4_7:    'us.anthropic.claude-opus-4-7',
  ANTHROPIC_CLAUDE_OPUS_4_6:    'us.anthropic.claude-opus-4-6',
  ANTHROPIC_CLAUDE_SONNET_4_6:  'us.anthropic.claude-sonnet-4-6',
  ANTHROPIC_CLAUDE_HAIKU_4_5:   'us.anthropic.claude-haiku-4-5-20251001-v1:0',
  ANTHROPIC_CLAUDE_OPUS_4_5:    'us.anthropic.claude-opus-4-5',
  ANTHROPIC_CLAUDE_SONNET_4_5:  'us.anthropic.claude-sonnet-4-5',
  ANTHROPIC_CLAUDE_SONNET_4:    'us.anthropic.claude-sonnet-4',
  ANTHROPIC_CLAUDE_OPUS_4_1:    'us.anthropic.claude-opus-4-1',

  // ── Meta Llama ───────────────────────────────────────────────────────────
  // Llama 4
  META_LLAMA4_MAVERICK_17B:     'us.meta.llama4-maverick-17b-instruct-v1:0',
  META_LLAMA4_SCOUT_17B:        'us.meta.llama4-scout-17b-instruct-v1:0',
  // Llama 3.3
  META_LLAMA3_3_70B:            'us.meta.llama3-3-70b-instruct-v1:0',

  // ── Mistral AI ───────────────────────────────────────────────────────────
  MISTRAL_SMALL:                'mistral.mistral-small-2402-v1:0',
  MINISTRAL_14B_3:              'mistral.ministral-3-14b-instruct',
  MINISTRAL_3_8B:               'mistral.ministral-3-8b-instruct',
  MINISTRAL_3B:                 'mistral.ministral-3-3b-instruct',
  MISTRAL_LARGE_3:              'mistral.mistral-large-3-675b-instruct',
  MISTRAL_LARGE:                'mistral.mistral-large-2402-v1:0',
  MISTRAL_7B_INSTRUCT:          'mistral.mistral-7b-instruct-v0:2',
  MIXTRAL_8X7B_INSTRUCT:        'mistral.mixtral-8x7b-instruct-v0:1',

  // ── OpenAI (OSS models on Bedrock) ───────────────────────────────────────
  OPENAI_GPT_OSS_120B:          'openai.gpt-oss-120b-1:0',
  OPENAI_GPT_OSS_20B:           'openai.gpt-oss-20b-1:0',

  // ── Qwen ─────────────────────────────────────────────────────────────────
  QWEN3_32B:                    'qwen.qwen3-32b-v1:0',
};
