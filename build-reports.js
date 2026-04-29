import {
  loadModelData,
  buildModelReport,
  writeModelReport,
  buildAggregateReport,
  writeAggregateReport,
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
  console.log('  Generating recommendations...');
  const recommendation = await generateRecommendation(summaries);
  writeAggregateReport(buildAggregateReport(summaries, prompt, generatedAt, colorMap, recommendation));
  await writeAllCharts(summaries, colorMap);

  console.log('\nDone. reports/report.html + charts written.');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
