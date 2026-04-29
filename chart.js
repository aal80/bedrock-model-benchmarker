import { ChartJSNodeCanvas } from 'chartjs-node-canvas';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { REPORTS_DIR } from './config.js';

const FONT_FAMILY = 'sans-serif';

const SCATTER_W = 1200;
const SCATTER_H = 800;
const BAR_W     = 1100;
const BAR_H     = 500;

const PALETTE = [
  '#4363d8', '#e6194b', '#3cb44b', '#f58231', '#911eb4',
  '#42d4f4', '#f032e6', '#bfef45', '#fabed4', '#469990',
  '#dcbeff', '#9A6324', '#fffac8', '#800000', '#aaffc3',
  '#808000', '#ffd8b1', '#000075', '#a9a9a9', '#000000',
];

function shortLabel(modelId) {
  return modelId
    .replace(/^us\./, '')
    .replace(/-v\d+:\d+$/, '')
    .replace(/:0$/, '');
}

export function buildColorMap(summaries) {
  const map = {};
  summaries.forEach((s, i) => { map[s.modelId] = PALETTE[i % PALETTE.length]; });
  return map;
}

function renderer(w, h) {
  return new ChartJSNodeCanvas({ width: w, height: h, backgroundColour: '#ffffff' });
}

// ── Quadrant background plugin ────────────────────────────────────────────
// X axis is reversed: left = high TTFT (bad), right = low TTFT (good)
// Y axis normal:      bottom = low TPS (bad),  top = high TPS (good)
// → top-right = best (green), bottom-left = worst (red), others = yellow

const quadrantPlugin = {
  id: 'quadrantBackground',
  beforeDraw(chart) {
    const { ctx, chartArea: { left, top, right, bottom }, scales: { x, y } } = chart;
    const xMid = x.getPixelForValue((x.min + x.max) / 2);
    const yMid = y.getPixelForValue((y.min + y.max) / 2);
    const a = 0.12;

    const regions = [
      { x1: left,  y1: top,  x2: xMid,  y2: yMid,   color: `rgba(255,193,7,${a})` },   // top-left:     yellow
      { x1: xMid,  y1: top,  x2: right, y2: yMid,   color: `rgba(40,167,69,${a})` },   // top-right:    green
      { x1: left,  y1: yMid, x2: xMid,  y2: bottom, color: `rgba(220,53,69,${a})` },   // bottom-left:  red
      { x1: xMid,  y1: yMid, x2: right, y2: bottom, color: `rgba(255,193,7,${a})` },   // bottom-right: yellow
    ];

    for (const r of regions) {
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);
    }
  },
};

// ── Scatter: TTFT p90 (x, reversed) vs TPS p90 (y) ───────────────────────

async function buildScatterChart(summaries, colorMap) {
  const datasets = summaries.map(s => ({
    label: shortLabel(s.modelId),
    data: [{ x: s.ttftStats.p90, y: s.tpsStats.p90 }],
    backgroundColor: colorMap[s.modelId],
    pointRadius: 8,
    pointHoverRadius: 10,
  }));

  const config = {
    type: 'scatter',
    data: { datasets },
    options: {
      animation: false,
      plugins: {
        title: {
          display: true,
          text: 'Model Performance — top-right = best (lowest TTFT p90, highest Tokens/s p90)',
          font: { size: 20, family: FONT_FAMILY },
          padding: { bottom: 20 },
        },
        legend: {
          position: 'right',
          labels: { font: { size: 14, family: FONT_FAMILY }, boxWidth: 14 },
        },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: TTFT p90=${ctx.parsed.x.toFixed(0)} ms, ${ctx.parsed.y.toFixed(1)} tok/s p90`,
          },
        },
      },
      scales: {
        x: {
          reverse: true,
          title: { display: true, text: '←  Time to First Token — p90 (ms)  |  lower is better →', font: { size: 15, family: FONT_FAMILY } },
          ticks: { font: { size: 13, family: FONT_FAMILY }, callback: v => `${v} ms` },
        },
        y: {
          title: { display: true, text: 'Output Tokens / Second — p90  →  higher is better', font: { size: 15, family: FONT_FAMILY } },
          ticks: { font: { size: 13, family: FONT_FAMILY } },
        },
      },
    },
  };

  return new ChartJSNodeCanvas({
    width: SCATTER_W, height: SCATTER_H, backgroundColour: '#ffffff',
    chartCallback: Chart => Chart.register(quadrantPlugin),
  }).renderToBuffer(config, 'image/png');
}

// ── Horizontal bar chart helper ───────────────────────────────────────────

async function buildBarChart(summaries, getValue, title, xLabel, colorMap, descending = false) {
  const sorted = [...summaries].sort((a, b) => descending ? getValue(b) - getValue(a) : getValue(a) - getValue(b));
  const labels = sorted.map(s => shortLabel(s.modelId));
  const data   = sorted.map(getValue);

  const config = {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: sorted.map(s => colorMap[s.modelId]),
        borderWidth: 0,
      }],
    },
    options: {
      animation: false,
      indexAxis: 'y',
      plugins: {
        title: { display: true, text: title, font: { size: 18, family: FONT_FAMILY }, padding: { bottom: 16 } },
        legend: { display: false },
      },
      scales: {
        x: {
          title: { display: true, text: xLabel, font: { size: 14, family: FONT_FAMILY } },
          ticks: { font: { size: 13, family: FONT_FAMILY } },
          beginAtZero: true,
        },
        y: { ticks: { font: { size: 13, family: FONT_FAMILY } } },
      },
    },
  };

  const h = Math.max(BAR_H, sorted.length * 40 + 140);
  return renderer(BAR_W, h).renderToBuffer(config, 'image/png');
}

// ── Public API ────────────────────────────────────────────────────────────

export async function writeAllCharts(summaries, colorMap) {
  const [scatter, ttftBar, tpsBar, e2eBar] = await Promise.all([
    buildScatterChart(summaries, colorMap),
    buildBarChart(summaries, s => s.ttftStats.p90, 'Time to First Token — p90 (ms, lower is better)', 'ms', colorMap),
    buildBarChart(summaries, s => s.tpsStats.p90, 'Output Tokens / Second — p90 (higher is better)', 'tokens/s', colorMap, true),
    buildBarChart(summaries, s => s.e2eStats.p50, 'End-to-End Latency — p50 (ms, lower is better)', 'ms', colorMap),
  ]);

  writeFileSync(join(REPORTS_DIR, 'model_perf.png'), scatter);
  writeFileSync(join(REPORTS_DIR, 'ttft_bar.png'), ttftBar);
  writeFileSync(join(REPORTS_DIR, 'tps_bar.png'), tpsBar);
  writeFileSync(join(REPORTS_DIR, 'e2e_bar.png'), e2eBar);

  console.log('  → saved reports/model_perf.png, ttft_bar.png, tps_bar.png, e2e_bar.png');
}
