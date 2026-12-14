/** Plain helper (safe for client + server). */
/** Hardest shift dark red → amber → easiest dark green (same as the worker). */
export function shiftDifficultyColor(idx: number, total: number): string {
  if (total <= 1) return 'rgb(21, 128, 61)';
  const ratio = idx / (total - 1);
  const red = [185, 28, 28], amber = [217, 119, 6], green = [21, 128, 61];
  const [a, b, f] = ratio <= 0.5 ? [red, amber, ratio * 2] : [amber, green, (ratio - 0.5) * 2];
  return `rgb(${a.map((v, i) => Math.round(v + f * (b[i] - v))).join(', ')})`;
}
