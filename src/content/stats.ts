import snapshot from "./generated/stats.json";

/**
 * Public project statistics, snapshotted by `node scripts/fetch-stats.mjs`
 * (never fetched at runtime). Re-run the script to refresh; `fetchedAt` is
 * shown next to every figure so a stale number is never presented as live.
 */
export interface Stats {
  fetchedAt: string;
  youtrack: {
    issues: number;
    resolved: number;
    reportedByMe: number;
    assignedToMe: number;
    resolvedAssignedToMe: number;
    sprints: number;
    first: string;
    last: string;
  };
  github: {
    publicRepos: number;
    ownRepos: number;
    commits: number;
    languages: { name: string; share: number }[];
    since: string;
  };
}

export const stats: Stats = snapshot;

/** "2026-12-06" → "6 Dec 2026". */
export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Whole-number percentage of a part. */
export const percent = (part: number, whole: number) => Math.round((part / whole) * 100);
