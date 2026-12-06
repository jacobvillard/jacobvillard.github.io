import { describe, expect, it } from "vitest";
import { buildDurations, phaseProgress, totalDuration } from "./timeline";

describe("lab animation timeline", () => {
  it("plays hierarchical A* as clusters → abstract route → path, with no explored phase", () => {
    const d = buildDurations({
      algorithm: "hpa",
      showClusters: true,
      clusters: 8,
      clusterPath: 4,
      explored: 300,
      path: 50,
      perSecond: 600,
    });
    expect(d.clusters).toBeGreaterThan(0);
    expect(d.abstract).toBeGreaterThan(0);
    expect(d.explored).toBe(0);
    const early = phaseProgress(d, d.clusters / 2);
    expect(early.clusters).toBeCloseTo(0.5);
    expect(early.abstract).toBe(0);
    expect(early.path).toBe(0);
    const late = phaseProgress(d, d.clusters + d.abstract + 1);
    expect(late.clusters).toBe(1);
    expect(late.abstract).toBe(1);
    expect(late.path).toBeGreaterThan(0);
  });

  it("plays flat A* as explored nodes then path, paced by search speed", () => {
    const d = buildDurations({
      algorithm: "astar",
      showClusters: true,
      clusters: 8,
      clusterPath: 0,
      explored: 600,
      path: 40,
      perSecond: 600,
    });
    expect(d.clusters).toBe(0);
    expect(d.explored).toBe(1000);
    expect(phaseProgress(d, 500).explored).toBeCloseTo(0.5);
    expect(phaseProgress(d, 500).path).toBe(0);
  });

  it("is fully complete at the end, and skips cluster phases when clusters are hidden", () => {
    const d = buildDurations({ algorithm: "hpa", showClusters: false, clusters: 8, clusterPath: 4, explored: 0, path: 30, perSecond: 600 });
    expect(d.clusters + d.abstract).toBe(0);
    expect(phaseProgress(d, totalDuration(d))).toEqual({ clusters: 1, abstract: 1, explored: 1, path: 1 });
  });
});
