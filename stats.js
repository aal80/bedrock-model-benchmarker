function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

export function stats(values) {
  if (values.length === 0) return { max: 0, p50: 0, p90: 0, p99: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  return {
    max: sorted[sorted.length - 1],
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
    p99: percentile(sorted, 99),
  };
}

export function fmt(ms) {
  return `${ms.toFixed(1)} ms`;
}

export function fmtStats(s) {
  return `p50=${fmt(s.p50)} p90=${fmt(s.p90)} p99=${fmt(s.p99)} max=${fmt(s.max)}`;
}

export function fmtTokenStats(s) {
  return `p50=${s.p50.toFixed(0)} p90=${s.p90.toFixed(0)} p99=${s.p99.toFixed(0)} max=${s.max.toFixed(0)}`;
}
