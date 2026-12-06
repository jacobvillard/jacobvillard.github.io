import { astar, mulberry32 } from "@/lib/pathfinding";
import { distance3, type Vec3 } from "./math3d";

/** A node of the 3D navigation lattice. `id` doubles as its array index. */
export interface LatticeNode extends Vec3 {
  id: number;
}

export interface LatticeEdge {
  a: number;
  b: number;
  length: number;
}

export interface LatticeGraph {
  nodes: LatticeNode[];
  edges: LatticeEdge[];
  /** adjacency[i] lists [neighbourId, edgeLength] pairs for node i. */
  adjacency: Array<Array<[number, number]>>;
}

export interface LatticeSearch {
  start: number;
  goal: number;
  path: number[] | null;
  /** Node ids in the exact order A* expanded (closed) them. */
  expandOrder: number[];
}

/**
 * Scatters `count` nodes inside a unit sphere with a minimum spacing
 * (rejection sampling, a cheap approximation of Poisson-disc sampling), then
 * links each node to its `k` nearest neighbours. Any disconnected islands are
 * bridged by their closest pair of nodes so every pair has a route.
 * Deterministic for a given seed.
 */
export function createLatticeGraph(seed: number, count: number, k = 3): LatticeGraph {
  const rng = mulberry32(seed);
  const minSpacing = 0.9 / Math.cbrt(count);
  const nodes: LatticeNode[] = [];

  let attempts = 0;
  while (nodes.length < count && attempts < count * 60) {
    attempts++;
    const p = { x: rng() * 2 - 1, y: rng() * 2 - 1, z: rng() * 2 - 1 };
    if (p.x * p.x + p.y * p.y + p.z * p.z > 1) continue; // outside the sphere
    // Relax spacing as attempts run out so we always reach `count`.
    const spacing = attempts < count * 40 ? minSpacing : minSpacing * 0.5;
    if (nodes.some((n) => distance3(n, p) < spacing)) continue;
    nodes.push({ id: nodes.length, ...p });
  }

  const edgeKeys = new Set<string>();
  const edges: LatticeEdge[] = [];
  const addEdge = (a: number, b: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ a, b, length: distance3(nodes[a], nodes[b]) });
  };

  for (const node of nodes) {
    const nearest = nodes
      .filter((other) => other.id !== node.id)
      .map((other) => ({ id: other.id, d: distance3(node, other) }))
      .sort((x, y) => x.d - y.d)
      .slice(0, k);
    nearest.forEach((n) => addEdge(node.id, n.id));
  }

  connectComponents(nodes, edges, addEdge);

  const adjacency: Array<Array<[number, number]>> = nodes.map(() => []);
  for (const edge of edges) {
    adjacency[edge.a].push([edge.b, edge.length]);
    adjacency[edge.b].push([edge.a, edge.length]);
  }
  return { nodes, edges, adjacency };
}

/** Repeatedly joins the first component to its nearest outside node until one component remains. */
function connectComponents(nodes: LatticeNode[], edges: LatticeEdge[], addEdge: (a: number, b: number) => void) {
  for (;;) {
    const component = componentOf(0, nodes.length, edges);
    if (component.size === nodes.length) return;
    let best = { a: -1, b: -1, d: Infinity };
    for (const a of component) {
      for (const node of nodes) {
        if (component.has(node.id)) continue;
        const d = distance3(nodes[a], node);
        if (d < best.d) best = { a, b: node.id, d };
      }
    }
    addEdge(best.a, best.b);
  }
}

/** Breadth-first flood fill from `start`; returns the set of reachable node ids. */
export function componentOf(start: number, count: number, edges: LatticeEdge[]): Set<number> {
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  for (const e of edges) {
    neighbours[e.a].push(e.b);
    neighbours[e.b].push(e.a);
  }
  const seen = new Set<number>([start]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of neighbours[current]) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/**
 * Runs the site's generic A* over the lattice: edge cost is the 3D edge
 * length and the heuristic is straight-line distance to the goal, which is
 * admissible (no route can be shorter than a straight line), so the path is optimal.
 */
export function searchLattice(graph: LatticeGraph, start: number, goal: number): LatticeSearch {
  const expandOrder: number[] = [];
  const goalNode = graph.nodes[goal];
  const result = astar<number>({
    start,
    goal,
    key: (id) => id,
    neighbors: (id) => graph.adjacency[id].map(([node, cost]) => ({ node, cost })),
    heuristic: (id) => distance3(graph.nodes[id], goalNode),
    onStep: (event) => {
      if (event.type === "expand") expandOrder.push(event.node);
    },
  });
  return { start, goal, path: result.path, expandOrder };
}

/** Picks a random start and the farthest of a few random candidates as the goal. */
export function pickRoute(graph: LatticeGraph, rng: () => number): { start: number; goal: number } {
  const n = graph.nodes.length;
  const start = Math.floor(rng() * n);
  let goal = (start + 1) % n;
  let farthest = -1;
  for (let i = 0; i < 12; i++) {
    const candidate = Math.floor(rng() * n);
    const d = distance3(graph.nodes[start], graph.nodes[candidate]);
    if (candidate !== start && d > farthest) {
      farthest = d;
      goal = candidate;
    }
  }
  return { start, goal };
}
