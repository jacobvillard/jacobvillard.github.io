import { describe, expect, it } from "vitest";
import {
  astar,
  buildHierarchy,
  findGridPath,
  findHierarchicalPath,
  generateScenario,
  Grid,
  MinHeap,
  mulberry32,
  randomInt,
  type Point,
} from "./index";

const key = (p: Point): string => `${p.x},${p.y}`;
const contiguous = (path: Point[]): boolean =>
  path.every((point, index) => index === 0 || Math.abs(point.x - path[index - 1].x) + Math.abs(point.y - path[index - 1].y) === 1);

function bfs(grid: Grid, start: Point, goal: Point): number {
  if (!grid.isWalkable(start.x, start.y) || !grid.isWalkable(goal.x, goal.y)) return Infinity;
  const queue: Array<[Point, number]> = [[start, 0]];
  const seen = new Set<string>([key(start)]);
  for (let i = 0; i < queue.length; i++) {
    const [point, distance] = queue[i];
    if (key(point) === key(goal)) return distance;
    for (const next of grid.neighbors4(point))
      if (!seen.has(key(next))) {
        seen.add(key(next));
        queue.push([next, distance + 1]);
      }
  }
  return Infinity;
}

describe("MinHeap", () => {
  it("orders values and agrees with sort under stress", () => {
    const heap = new MinHeap<number>((a, b) => a - b);
    const values: number[] = [];
    const rng = mulberry32(17);
    for (let i = 0; i < 5000; i++) {
      const value = randomInt(rng, -10000, 10000);
      values.push(value);
      heap.push(value);
    }
    expect(heap.size).toBe(values.length);
    expect(heap.peek()).toBe(Math.min(...values));
    expect(Array.from({ length: values.length }, () => heap.pop())).toEqual(values.sort((a, b) => a - b));
    heap.clear();
    expect(heap.size).toBe(0);
  });
});

describe("generic A*", () => {
  it("finds optimal paths, unreachable paths, and respects caps", () => {
    const edges = new Map<string, Array<{ node: string; cost: number }>>([
      [
        "a",
        [
          { node: "b", cost: 5 },
          { node: "c", cost: 1 },
        ],
      ],
      ["c", [{ node: "b", cost: 1 }]],
      ["b", [{ node: "d", cost: 1 }]],
    ]);
    const options = {
      start: "a",
      goal: "d",
      key: (node: string) => node,
      neighbors: (node: string) => edges.get(node) ?? [],
      heuristic: (_: string) => 0,
    };
    expect(astar(options)).toMatchObject({ path: ["a", "c", "b", "d"], cost: 3 });
    expect(astar({ ...options, goal: "missing" }).path).toBeNull();
    expect(astar({ ...options, maxIterations: 1 }).path).toBeNull();
  });
});

describe("Grid A*", () => {
  it("matches BFS over 200 seeded obstacle grids and records valid events", () => {
    const rng = mulberry32(92);
    for (let run = 0; run < 200; run++) {
      const grid = new Grid(12, 9);
      for (let y = 0; y < grid.height; y++) for (let x = 0; x < grid.width; x++) if (rng() < 0.24) grid.setWall(x, y, true);
      const start = { x: 0, y: 0 };
      const goal = { x: 11, y: 8 };
      grid.setWall(0, 0, false);
      grid.setWall(11, 8, false);
      const result = findGridPath(grid, start, goal);
      const optimal = bfs(grid, start, goal);
      expect(result.cost).toBe(optimal);
      expect(result.explored[0]).toEqual(start);
      expect(result.explored.every((point) => grid.isWalkable(point.x, point.y))).toBe(true);
      if (result.path) {
        expect(result.path[0]).toEqual(start);
        expect(result.path[result.path.length - 1]).toEqual(goal);
        expect(contiguous(result.path)).toBe(true);
      }
    }
  });
});

describe("scenario generation", () => {
  it("is deterministic and produces a route for 100 seeds", () => {
    for (let seed = 0; seed < 100; seed++) {
      const a = generateScenario({ width: 24, height: 14, seed });
      const b = generateScenario({ width: 24, height: 14, seed });
      expect(a.start).toEqual(b.start);
      expect(a.goal).toEqual(b.goal);
      expect(a.result.path).toEqual(b.result.path);
      expect(a.result.path).not.toBeNull();
    }
  });
});

describe("hierarchical A*", () => {
  it("returns contiguous walkable paths with bounded HPA* cost", () => {
    for (let seed = 0; seed < 20; seed++) {
      const scenario = generateScenario({ width: 40, height: 40, wallDensity: 0.2, seed });
      const result = findHierarchicalPath(buildHierarchy(scenario.grid, 10), scenario.start, scenario.goal);
      expect(result.path).not.toBeNull();
      const path = result.path!;
      expect(path[0]).toEqual(scenario.start);
      expect(path[path.length - 1]).toEqual(scenario.goal);
      expect(contiguous(path)).toBe(true);
      expect(path.every((point) => scenario.grid.isWalkable(point.x, point.y))).toBe(true);
      expect(result.cost).toBeGreaterThanOrEqual(scenario.result.cost);
      expect(result.cost).toBeLessThanOrEqual(scenario.result.cost * 1.5);
    }
  });

  it("returns null when the goal is walled off", () => {
    const grid = new Grid(10, 10);
    const goal = { x: 5, y: 5 };
    for (const point of [
      { x: 5, y: 4 },
      { x: 6, y: 5 },
      { x: 5, y: 6 },
      { x: 4, y: 5 },
    ])
      grid.setWall(point.x, point.y, true);
    expect(findHierarchicalPath(buildHierarchy(grid, 5), { x: 0, y: 0 }, goal).path).toBeNull();
  });
});

describe("astar node keys", () => {
  it("treats the number 1 and the string '1' as different nodes", () => {
    type Node = number | string;
    const result = astar<Node>({
      start: 1,
      goal: "1",
      key: (node) => node,
      neighbors: (node) => (node === 1 ? [{ node: "1", cost: 1 }] : []),
      heuristic: () => 0,
    });
    expect(result.path).toEqual([1, "1"]);
    expect(result.cost).toBe(1);
  });
});
