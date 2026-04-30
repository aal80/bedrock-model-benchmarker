import {
  loadModelData,
  buildModelReport,
  writeModelReport,
  buildAggregateReport,
  writeAggregateReport,
  writePdfReport,
  printModelSummary,
} from './reporter.js';
import { buildColorMap, writeAllCharts } from './chart.js';
import { generateRecommendation } from './recommend.js';

async function main() {
  const dataFiles = loadModelData();
  const generatedAt = new Date().toISOString();

  console.log(`Building reports for ${dataFiles.length} model(s)...`);

  const summaries = [];

  for (const { modelId, prompt, allResults } of dataFiles) {
    const { report, summary } = buildModelReport(modelId, prompt, allResults, generatedAt);
    writeModelReport(modelId, report);
    printModelSummary(summary);
    summaries.push(summary);
  }

  const prompt = dataFiles[0].prompt;
  const colorMap = buildColorMap(summaries);
  const samples = dataFiles.map(({ modelId, allResults }) => {
    const successful = allResults.filter(r => r.ok && r.text);
    const pick = successful[Math.floor(Math.random() * successful.length)];
    return pick ? { modelId, text: pick.text } : null;
  }).filter(Boolean);
  console.log('  Generating recommendations...');
  const recommendation = await generateRecommendation(summaries);
  writeAggregateReport(buildAggregateReport(summaries, prompt, generatedAt, colorMap, recommendation, samples));
  await writeAllCharts(summaries, colorMap);
  console.log('  Generating PDF...');
  await writePdfReport();

  console.log('\nDone. reports/report.html + report.pdf + charts written.');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
