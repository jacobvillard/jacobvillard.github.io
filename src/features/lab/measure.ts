/**
 * Honest timing for the lab, measured with performance.now() in the visitor's own browser.
 *
 * Browsers deliberately coarsen performance.now() (Chrome to 100 µs unless the page is
 * cross-origin isolated), and one A* search on this grid takes a few microseconds, so timing
 * single runs only ever reads 0 or 100 µs. Instead each sample times a *batch*: the search is
 * repeated until the batch lasts well beyond the timer's step, and the batch time is divided
 * by the run count. The result is the median of several batches, so one GC pause doesn't skew it.
 */
export interface TimingOptions {
  /** Number of timed batches; the median is reported. */
  samples?: number;
  /** Grow each batch until it takes at least this long (ms). */
  minBatchMs?: number;
  /** Upper bound on runs per batch, so a slow search can't stall the page. */
  maxRunsPerBatch?: number;
  /** Clock, injectable for tests. */
  now?: () => number;
}

/**
 * The same measurement as a generator that yields after every timed batch, so a caller can spread
 * it over several tasks and keep the page responsive. Each batch lasts roughly `minBatchMs`.
 */
export function* medianTimeSteps(run: () => void, options: TimingOptions = {}): Generator<void, number, void> {
  const { samples = 7, minBatchMs = 3, maxRunsPerBatch = 4096, now = () => performance.now() } = options;
  const timeBatch = (runs: number) => {
    const start = now();
    for (let i = 0; i < runs; i++) run();
    return now() - start;
  };

  // Calibrate: double the batch size until one batch outlasts the timer resolution comfortably.
  let runs = 1;
  while (runs < maxRunsPerBatch && timeBatch(runs) < minBatchMs) {
    runs *= 2;
    yield;
  }

  const perRun: number[] = [];
  for (let i = 0; i < samples; i++) {
    perRun.push(timeBatch(runs) / runs);
    yield;
  }
  perRun.sort((a, b) => a - b);
  const mid = Math.floor(perRun.length / 2);
  return perRun.length % 2 ? perRun[mid] : (perRun[mid - 1] + perRun[mid]) / 2;
}

/** Runs the whole measurement synchronously. */
export function medianTime(run: () => void, options: TimingOptions = {}): number {
  const steps = medianTimeSteps(run, options);
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

/** Always in milliseconds, with enough decimals that sub-millisecond searches stay distinguishable. */
export function formatMs(ms: number): string {
  if (ms < 0.001) return "< 0.001 ms";
  if (ms < 1) return `${ms.toFixed(3)} ms`;
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  return `${ms.toFixed(1)} ms`;
}
