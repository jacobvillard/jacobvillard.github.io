/**
 * Honest timing for the lab: runs a function repeatedly and reports the
 * median wall-clock time measured with performance.now() in the visitor's
 * own browser. Median (not mean) so one GC pause doesn't skew the number.
 */
export function medianTime(run: () => void, iterations = 25): number {
  const samples: number[] = [];
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    run();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  return samples.length % 2 ? samples[mid] : (samples[mid - 1] + samples[mid]) / 2;
}

/** Formats milliseconds with sensible precision (µs for tiny values). */
export function formatMs(ms: number): string {
  // Browsers coarsen performance.now() (often to 0.1 ms), so a 0 median means "faster than the clock can see".
  if (ms === 0) return "< timer resolution";
  if (ms < 0.1) return `${(ms * 1000).toFixed(0)} µs`;
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  return `${ms.toFixed(1)} ms`;
}
