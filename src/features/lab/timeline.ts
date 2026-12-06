/**
 * The lab's animation is a sequence of phases, played in order:
 *   clusters  – hierarchical A* only: the precomputed clusters and their entrances are built
 *   abstract  – hierarchical A* only: the cluster-level route is found
 *   explored  – flat A* only: nodes appear in the order the search expanded them
 *   path      – the final path is traced from start to goal
 * Durations are in milliseconds; a phase of 0 ms is skipped.
 */
export interface PhaseDurations {
  clusters: number;
  abstract: number;
  explored: number;
  path: number;
}
export type Phase = keyof PhaseDurations;
const ORDER: Phase[] = ["clusters", "abstract", "explored", "path"];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function totalDuration(d: PhaseDurations): number {
  return d.clusters + d.abstract + d.explored + d.path;
}

/** Per-phase completion (0..1) after `elapsed` ms: earlier phases finish before later ones start. */
export function phaseProgress(d: PhaseDurations, elapsed: number): Record<Phase, number> {
  let remaining = elapsed;
  const result = { clusters: 1, abstract: 1, explored: 1, path: 1 };
  for (const phase of ORDER) {
    const duration = d[phase];
    if (duration <= 0) continue;
    result[phase] = clamp(remaining / duration, 0, 1);
    remaining -= duration;
  }
  return result;
}

export interface TimelineInput {
  algorithm: "astar" | "hpa";
  showClusters: boolean;
  clusters: number;
  clusterPath: number;
  explored: number;
  path: number;
  /** Search playback speed: expanded nodes per second. */
  perSecond: number;
}

/** Durations for one run. Cluster building is shown first because it really is a one-off precomputation. */
export function buildDurations(input: TimelineInput): PhaseDurations {
  const hpa = input.algorithm === "hpa";
  return {
    clusters: hpa && input.showClusters ? clamp(input.clusters * 110, 600, 1600) : 0,
    abstract: hpa && input.showClusters && input.clusterPath > 0 ? clamp(input.clusterPath * 160, 400, 1000) : 0,
    explored: hpa ? 0 : (input.explored / Math.max(1, input.perSecond)) * 1000,
    // The path is traced at a readable pace, whatever the search speed.
    path: input.path > 0 ? clamp(input.path * 22, 350, 1400) : 0,
  };
}
