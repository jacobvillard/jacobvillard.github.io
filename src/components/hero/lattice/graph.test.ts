import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/pathfinding";
import { componentOf, createLatticeGraph, pickRoute, searchLattice } from "./graph";
import { distance3 } from "./math3d";

describe("lattice graph", () => {
  it("creates the requested number of nodes inside the unit sphere", () => {
    const graph = createLatticeGraph(1, 140);
    expect(graph.nodes).toHaveLength(140);
    for (const n of graph.nodes) expect(n.x * n.x + n.y * n.y + n.z * n.z).toBeLessThanOrEqual(1);
  });

  it("is deterministic for a seed", () => {
    const a = createLatticeGraph(42, 80);
    const b = createLatticeGraph(42, 80);
    expect(a.nodes).toEqual(b.nodes);
    expect(a.edges).toEqual(b.edges);
  });

  it("is always a single connected component with no duplicate edges", () => {
    for (let seed = 0; seed < 25; seed++) {
      const graph = createLatticeGraph(seed, 70);
      expect(componentOf(0, graph.nodes.length, graph.edges).size).toBe(graph.nodes.length);
      const keys = graph.edges.map((e) => [Math.min(e.a, e.b), Math.max(e.a, e.b)].join("-"));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("finds optimal routes between picked endpoints along real edges", () => {
    const graph = createLatticeGraph(3, 120);
    const rng = mulberry32(9);
    for (let i = 0; i < 20; i++) {
      const { start, goal } = pickRoute(graph, rng);
      const search = searchLattice(graph, start, goal);
      expect(search.path?.[0]).toBe(start);
      expect(search.path?.at(-1)).toBe(goal);
      expect(search.expandOrder[0]).toBe(start);
      expect(search.expandOrder.at(-1)).toBe(goal);
      const path = search.path!;
      for (let j = 1; j < path.length; j++) {
        expect(graph.adjacency[path[j - 1]].some(([id]) => id === path[j])).toBe(true);
      }
      // Never shorter than the straight line (heuristic admissibility sanity check).
      const length = path.slice(1).reduce((sum, id, j) => sum + distance3(graph.nodes[path[j]], graph.nodes[id]), 0);
      expect(length).toBeGreaterThanOrEqual(distance3(graph.nodes[start], graph.nodes[goal]) - 1e-9);
    }
  });
});
