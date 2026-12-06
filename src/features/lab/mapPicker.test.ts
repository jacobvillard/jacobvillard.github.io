import { describe, expect, it } from "vitest";
import { findGridPath } from "@/lib/pathfinding";
import { pickMap } from "./mapPicker";

// The sizes the lab and the A* showcase use (desktop and phone).
const SIZES = [
  { width: 40, height: 24, clusterSize: 8 },
  { width: 24, height: 16, clusterSize: 8 },
  { width: 40, height: 20, clusterSize: 10 },
  { width: 20, height: 20, clusterSize: 10 },
  { width: 20, height: 14, clusterSize: 10 },
];

describe("pickMap", () => {
  for (const size of SIZES) {
    for (const favour of ["astar", "hpa"] as const) {
      it(`builds solvable ${size.width}×${size.height} maps that favour ${favour}`, () => {
        for (let seed = 1; seed <= 10; seed++) {
          const map = pickMap({ ...size, seed, favour });
          expect(findGridPath(map.grid, map.start, map.goal).path).not.toBeNull();
          expect(map.favour).toBe(favour);
          expect(map.favoured).toBe(true);
          if (favour === "astar") expect(map.flatExpanded).toBeLessThan(map.hpaExpanded);
          else expect(map.hpaExpanded).toBeLessThan(map.flatExpanded);
        }
      });
    }
  }

  it("is deterministic for a seed", () => {
    const a = pickMap({ width: 40, height: 24, clusterSize: 8, seed: 5, favour: "hpa" });
    const b = pickMap({ width: 40, height: 24, clusterSize: 8, seed: 5, favour: "hpa" });
    expect(a.start).toEqual(b.start);
    expect(a.goal).toEqual(b.goal);
    expect(a.flatExpanded).toBe(b.flatExpanded);
  });
});
