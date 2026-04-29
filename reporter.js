import { writeFileSync, readFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { PROMPT_FILE, ITERATIONS, PARALLELISM, AWS_REGION, REPORTS_DIR, AGGREGATE_REPORT_PATH } from './config.js';
import { stats, fmt, fmtStats, fmtTokenStats } from './stats.js';

export function prepareReportsDir() {
  if (existsSync(REPORTS_DIR)) rmSync(REPORTS_DIR, { recursive: true });
  mkdirSync(REPORTS_DIR, { recursive: true });
}

function safeName(modelId) {
  return modelId.replace(/[:/]/g, '_');
}

export function modelDataPath(modelId) {
  return join(REPORTS_DIR, `${safeName(modelId)}.json`);
}

export function modelReportPath(modelId) {
  return join(REPORTS_DIR, `${safeName(modelId)}.md`);
}

// ── Benchmark step (JSON only) ─────────────────────────────────────────────

export function writeModelData(modelId, prompt, allResults, generatedAt) {
  const data = { modelId, prompt, generatedAt, allResults };
  writeFileSync(modelDataPath(modelId), JSON.stringify(data, null, 2), 'utf-8');
  console.log(`  → saved reports/${safeName(modelId)}.json`);
}

export function loadModelData() {
  if (!existsSync(REPORTS_DIR)) {
    throw new Error(`reports/ directory not found — run benchmarks first`);
  }
  const files = readdirSync(REPORTS_DIR).filter(f => f.endsWith('.json') && f !== 'report.json');
  if (files.length === 0) {
    throw new Error(`No JSON data files found in reports/ — run benchmarks first`);
  }
  return files.map(f => JSON.parse(readFileSync(join(REPORTS_DIR, f), 'utf-8')));
}

// ── Report-building step (MD from JSON data) ───────────────────────────────

export function buildModelReport(modelId, prompt, allResults, generatedAt) {
  const successful = allResults.filter(r => r.ok);
  const failed = allResults.filter(r => !r.ok);
  const errorRate = (failed.length / allResults.length) * 100;

  const e2eStats   = stats(successful.map(r => r.e2eLatency));
  const ttftStats  = stats(successful.map(r => r.firstTokenTime));
  const tokenStats = stats(successful.map(r => r.outputTokens));
  const tpsStats   = stats(successful.map(r => r.tokensPerSecond));

  const errors = failed.map(r => `- ${r.error}`).join('\n') || '_None_';

  const report = `# Benchmark Report — \`${modelId}\`

**Generated:** ${generatedAt}

## Configuration

| Parameter | Value |
|-----------|-------|
| Model ID | \`${modelId}\` |
| Prompt file | \`${PROMPT_FILE}\` |
| Iterations | ${ITERATIONS} |
| Parallelism | ${PARALLELISM} |
| AWS Region | ${AWS_REGION} |

## Prompt

\`\`\`
${prompt}
\`\`\`

## Results Summary

| Metric | Value |
|--------|-------|
| Total runs | ${allResults.length} |
| Successful | ${successful.length} |
| Failed | ${failed.length} |
| **Error rate** | **${errorRate.toFixed(1)}%** |

## Latency — End-to-End (ms)

| p50 | p90 | p99 | max |
|-----|-----|-----|-----|
| ${fmt(e2eStats.p50)} | ${fmt(e2eStats.p90)} | ${fmt(e2eStats.p99)} | ${fmt(e2eStats.max)} |

## Latency — Time to First Token (ms)

| p50 | p90 | p99 | max |
|-----|-----|-----|-----|
| ${fmt(ttftStats.p50)} | ${fmt(ttftStats.p90)} | ${fmt(ttftStats.p99)} | ${fmt(ttftStats.max)} |

## Output Tokens

| p50 | p90 | p99 | max |
|-----|-----|-----|-----|
| ${tokenStats.p50.toFixed(0)} | ${tokenStats.p90.toFixed(0)} | ${tokenStats.p99.toFixed(0)} | ${tokenStats.max.toFixed(0)} |

## Output Tokens / Second

| p50 | p90 | p99 | max |
|-----|-----|-----|-----|
| ${tpsStats.p50.toFixed(1)} | ${tpsStats.p90.toFixed(1)} | ${tpsStats.p99.toFixed(1)} | ${tpsStats.max.toFixed(1)} |

## Individual Run Data

| # | Status | E2E (ms) | TTFT (ms) | Output Tokens | Tokens/s |
|---|--------|----------|-----------|---------------|----------|
${allResults.map((r, i) =>
  r.ok
    ? `| ${i + 1} | ✅ | ${r.e2eLatency.toFixed(1)} | ${r.firstTokenTime.toFixed(1)} | ${r.outputTokens} | ${r.tokensPerSecond.toFixed(1)} |`
    : `| ${i + 1} | ❌ | — | — | — | — |`
).join('\n')}

## Errors

${errors}
`;

  const summary = { modelId, successful: successful.length, failed: failed.length, errorRate, e2eStats, ttftStats, tokenStats, tpsStats };
  return { report, summary };
}

export function writeModelReport(modelId, report) {
  writeFileSync(modelReportPath(modelId), report, 'utf-8');
  console.log(`  → saved reports/${safeName(modelId)}.md`);
}

function tableRows(summaries, cols, highlightCol) {
  return summaries.map(s =>
    `<tr>${cols.map((c, i) => `<td${i === highlightCol ? ' class="p90"' : ''}>${c(s)}</td>`).join('')}</tr>`
  ).join('\n');
}

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function buildAggregateReport(summaries, prompt, generatedAt, colorMap = {}, recommendation = '') {
  const swatch = s => {
    const color = colorMap[s.modelId] || '#888';
    return `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:6px;flex-shrink:0"></span>`;
  };
  const link = s => `<span style="display:flex;align-items:center">${swatch(s)}<a href="./${safeName(s.modelId)}.md"><code>${esc(s.modelId)}</code></a></span>`;

  const byTtftP50 = [...summaries].sort((a, b) => a.ttftStats.p90 - b.ttftStats.p90);
  const byTpsP50  = [...summaries].sort((a, b) => b.tpsStats.p90  - a.tpsStats.p90);
  const byE2eP50  = [...summaries].sort((a, b) => a.e2eStats.p90  - b.e2eStats.p90);

  const ttftBody = tableRows(byTtftP50, [
    link,
    s => fmt(s.ttftStats.p50), s => fmt(s.ttftStats.p90),
    s => fmt(s.ttftStats.p99), s => fmt(s.ttftStats.max),
  ], 2);

  const tpsBody = tableRows(byTpsP50, [
    link,
    s => s.tpsStats.p50.toFixed(1), s => s.tpsStats.p90.toFixed(1),
    s => s.tpsStats.p99.toFixed(1), s => s.tpsStats.max.toFixed(1),
  ], 2);

  const e2eBody = tableRows(byE2eP50, [
    link,
    s => `${s.errorRate.toFixed(1)}%`,
    s => s.successful + s.failed,
    s => fmt(s.e2eStats.p50), s => fmt(s.e2eStats.p90),
    s => fmt(s.e2eStats.p99), s => fmt(s.e2eStats.max),
  ], 4);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bedrock Model Comparison Report</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<style>
  html { font-size: 125%; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Liberation Sans", "DejaVu Sans", Arial, sans-serif; }
  body { background: #f8f9fa; padding: 2rem; }
  .page-header { border-bottom: 3px solid #dee2e6; padding-bottom: 1rem; margin-bottom: 2rem; }
  .section-title { font-size: 1.1rem; font-weight: 600; color: #343a40; border-bottom: 2px solid #dee2e6; padding-bottom: 0.4rem; margin: 2rem 0 0.75rem; }
  img { max-width: 100%; border: 1px solid #dee2e6; border-radius: 8px; margin-bottom: 1rem; }
  .table thead th { background: #343a40; color: #fff; white-space: nowrap; }
  .table thead th.p90 { background: #1a6fc4; }
  .table td.p90 { background: #dbeafe; font-weight: 600; }
  .table tbody tr:hover td.p90 { background: #b3d1f7; }
  .table td:first-child { white-space: normal; }
</style>
</head>
<body>
<div class="container-xl">

<div class="page-header">
  <h1 class="h3 mb-1">Bedrock Model Comparison Report</h1>
  <p class="text-muted small mb-0">Generated: ${esc(generatedAt)}</p>
</div>

<div class="section-title">Configuration</div>
<div class="card mb-4">
  <div class="card-body py-3">
    <dl class="row mb-0">
      <dt class="col-sm-3 text-muted">Prompt file</dt>   <dd class="col-sm-9"><code>${esc(PROMPT_FILE)}</code></dd>
      <dt class="col-sm-3 text-muted">Iterations</dt>    <dd class="col-sm-9">${ITERATIONS} per model</dd>
      <dt class="col-sm-3 text-muted">Parallelism</dt>   <dd class="col-sm-9">${PARALLELISM}</dd>
      <dt class="col-sm-3 text-muted">AWS Region</dt>    <dd class="col-sm-9">${esc(AWS_REGION)}</dd>
      <dt class="col-sm-3 text-muted">Models tested</dt> <dd class="col-sm-9">${summaries.length}</dd>
    </dl>
  </div>
</div>

<div class="section-title">Prompt</div>
<pre class="bg-light border rounded p-3 small mb-4" style="white-space:pre-wrap;word-break:break-word;">${esc(prompt)}</pre>

${recommendation ? `
<div class="section-title">Recommendations</div>
<div class="card mb-4 border-success">
  <div class="card-body">
    <div class="mb-0">${recommendation}</div>
  </div>
</div>
` : ''}
<div class="section-title">Model Performance Comparison</div>
<img src="./model_perf.png" alt="TTFT vs Tokens/s scatter plot" class="mb-4">

<div class="section-title">Time to First Token (ms) — sorted by p90 ↑</div>
<img src="./ttft_bar.png" alt="TTFT p90 bar chart">
<div class="table-responsive mb-4">
  <table class="table table-hover table-bordered align-middle">
    <thead><tr><th>Model</th><th>p50</th><th class="p90">p90 (sorted by)</th><th>p99</th><th>max</th></tr></thead>
    <tbody>${ttftBody}</tbody>
  </table>
</div>

<div class="section-title">Output Tokens / Second — sorted by p90 ↓</div>
<img src="./tps_bar.png" alt="Tokens/s p90 bar chart">
<div class="table-responsive mb-4">
  <table class="table table-hover table-bordered align-middle">
    <thead><tr><th>Model</th><th>p50</th><th class="p90">p90 (sorted by)</th><th>p99</th><th>max</th></tr></thead>
    <tbody>${tpsBody}</tbody>
  </table>
</div>

<div class="section-title">Error Rate &amp; End-to-End Latency (ms) — sorted by p90 ↑</div>
<img src="./e2e_bar.png" alt="E2E latency p50 bar chart">
<div class="table-responsive mb-4">
  <table class="table table-hover table-bordered align-middle">
    <thead><tr><th>Model</th><th>Error rate</th><th>Runs</th><th>E2E p50</th><th class="p90">E2E p90 (sorted by)</th><th>E2E p99</th><th>E2E max</th></tr></thead>
    <tbody>${e2eBody}</tbody>
  </table>
</div>

</div>
</body>
</html>
`;
}

export function writeAggregateReport(report) {
  writeFileSync(AGGREGATE_REPORT_PATH, report, 'utf-8');
  console.log('  → saved reports/report.html');
}

export function printModelSummary(summary) {
  console.log(`\n  Results for ${summary.modelId}:`);
  console.log(`    Error rate:    ${summary.errorRate.toFixed(1)}%`);
  console.log(`    E2E latency:   ${fmtStats(summary.e2eStats)}`);
  console.log(`    TTFT:          ${fmtStats(summary.ttftStats)}`);
  console.log(`    Output tokens: ${fmtTokenStats(summary.tokenStats)}`);
  console.log(`    Tokens/sec:    ${fmtStats(summary.tpsStats)}`);
}
