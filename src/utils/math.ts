export function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

export function nearest(points: readonly number[], x: number): { p: number; d: number } {
  if (points.length === 0) throw new Error("nearest(): points is empty");

  let best = points[0];
  let bestD = Math.abs(x - best);
  for (let i = 1; i < points.length; i++) {
    const d = Math.abs(x - points[i]);
    if (d < bestD) {
      bestD = d;
      best = points[i];
    }
  }
  return { p: best, d: bestD };
}
