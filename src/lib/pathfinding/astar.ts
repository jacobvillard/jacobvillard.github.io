import { MinHeap } from "./minHeap";

/** A node identity. Numbers and strings are distinct keys. */
export type NodeKey = number | string;

/** Configuration for generic graph A*. GCost, HCost and FCost are all numbers. */
export interface AStarOptions<N> {
  start: N;
  goal: N;
  key: (node: N) => NodeKey;
  neighbors: (node: N) => Iterable<{ node: N; cost: number }>;
  heuristic: (node: N) => number;
  maxIterations?: number;
  onStep?: (event: AStarStepEvent<N>) => void;
}

/** An observable A* open-set or expansion event. */
export type AStarStepEvent<N> =
  { type: "expand"; node: N; g: number; f: number } | { type: "open"; node: N; g: number; f: number; parent: N };

/** The final A* path plus honest search counters. */
export interface AStarResult<N> {
  path: N[] | null;
  cost: number;
  expanded: number;
  iterations: number;
}

interface QueueEntry<N> {
  node: N;
  key: NodeKey;
  g: number;
  h: number;
  f: number;
}

/**
 * Finds a least-cost graph path using A*. The open set uses lazy deletion: a
 * better GCost adds a new entry and obsolete entries are skipped on pop.
 */
export function astar<N>(opts: AStarOptions<N>): AStarResult<N> {
  // Keys are used as-is: 1 and "1" are different nodes (Map compares with SameValueZero).
  const id = (node: N): NodeKey => opts.key(node);
  const startKey = id(opts.start);
  const goalKey = id(opts.goal);
  const gScores = new Map<NodeKey, number>([[startKey, 0]]);
  const nodes = new Map<NodeKey, N>([[startKey, opts.start]]);
  const parents = new Map<NodeKey, NodeKey>();
  const open = new MinHeap<QueueEntry<N>>((a, b) => a.f - b.f || a.h - b.h);
  const startH = opts.heuristic(opts.start);
  open.push({ node: opts.start, key: startKey, g: 0, h: startH, f: startH });
  const max = opts.maxIterations ?? 1_000_000;
  let expanded = 0;
  let iterations = 0;

  while (open.size > 0 && iterations < max) {
    iterations++;
    const current = open.pop()!;
    if (gScores.get(current.key) !== current.g) continue;
    expanded++;
    opts.onStep?.({ type: "expand", node: current.node, g: current.g, f: current.f });
    if (current.key === goalKey) {
      const path: N[] = [];
      let cursor: NodeKey | undefined = goalKey;
      while (cursor !== undefined) {
        path.push(nodes.get(cursor)!);
        cursor = parents.get(cursor);
      }
      path.reverse();
      return { path, cost: current.g, expanded, iterations };
    }
    for (const edge of opts.neighbors(current.node)) {
      if (!Number.isFinite(edge.cost) || edge.cost < 0) continue;
      const nextKey = id(edge.node);
      const nextG = current.g + edge.cost;
      if (nextG >= (gScores.get(nextKey) ?? Infinity)) continue;
      const h = opts.heuristic(edge.node);
      gScores.set(nextKey, nextG);
      nodes.set(nextKey, edge.node);
      parents.set(nextKey, current.key);
      open.push({ node: edge.node, key: nextKey, g: nextG, h, f: nextG + h });
      opts.onStep?.({ type: "open", node: edge.node, g: nextG, f: nextG + h, parent: current.node });
    }
  }
  return { path: null, cost: Infinity, expanded, iterations };
}
