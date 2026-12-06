import { astar } from "./astar";
import { Grid, manhattan, type Point } from "./grid";

/**
 * Hierarchical pathfinding (HPA*), adapted from my Unity/C# project.
 *
 * Offline (buildHierarchy):
 *   1. Split the grid into fixed-size square clusters.
 *   2. Find entrances: for every maximal run of open cells along a border shared by two clusters,
 *      add one entrance pair at its middle (or two, at its ends, if the run is long).
 *   3. Precompute the shortest path between every pair of entrances within the same cluster.
 *
 * Per query (findHierarchicalPath):
 *   4. Insert start and goal into the abstract graph, connected to the entrances of their cluster.
 *   5. Run A* over the small abstract graph.
 *   6. Stitch the stored concrete paths of each abstract edge into one grid path.
 *
 * Trade-off: paths must pass through entrance cells, so they can be slightly longer than flat
 * A*'s optimal path, in exchange for searching far fewer nodes per query.
 */

/** A fixed-size rectangular region with inclusive grid bounds. */
export interface Cluster {
  id: number;
  cx: number;
  cy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A walkable border cell that connects one cluster to its neighbour. */
export interface Entrance {
  id: number;
  cluster: number;
  point: Point;
}

/** Precomputed abstraction: clusters, entrances, entrance-to-entrance edges and the build cost. */
export interface HierarchicalGraph {
  grid: Grid;
  clusterSize: number;
  clusters: Cluster[];
  entrances: Entrance[];
  edges: Map<number, { to: number; cost: number; path: Point[] }[]>;
  buildExpanded: number;
}

/** Result of a hierarchical query, with node expansions split by phase. */
export interface HierarchicalResult {
  path: Point[] | null;
  cost: number;
  clusterPath: number[];
  abstractExpanded: number;
  refineExpanded: number;
  totalExpanded: number;
}

/** Border runs at least this long get an entrance at each end instead of one in the middle. */
const LONG_RUN = 6;

type EntranceEdges = HierarchicalGraph["edges"];

interface AbstractNode {
  id: string;
  point: Point;
  cluster: number;
}

interface AbstractEdge {
  to: string;
  cost: number;
  path: Point[];
}

interface LocalPath {
  path: Point[] | null;
  cost: number;
  expanded: number;
}

// ---------------------------------------------------------------------------------------------
// Building the hierarchy
// ---------------------------------------------------------------------------------------------

/** Precomputes clusters, entrances and intra-cluster paths for a grid. */
export function buildHierarchy(grid: Grid, clusterSize: number): HierarchicalGraph {
  if (!Number.isInteger(clusterSize) || clusterSize <= 0) {
    throw new Error("clusterSize must be a positive integer.");
  }

  const clusters = createClusters(grid, clusterSize);
  const edges: EntranceEdges = new Map();
  const entrances = findEntrances(grid, clusters, clusterSize, edges);
  const buildExpanded = connectEntrancesWithinClusters(grid, clusters, entrances, edges);

  return { grid, clusterSize, clusters, entrances, edges, buildExpanded };
}

function createClusters(grid: Grid, clusterSize: number): Cluster[] {
  const clusters: Cluster[] = [];
  const cols = Math.ceil(grid.width / clusterSize);
  const rows = Math.ceil(grid.height / clusterSize);

  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      clusters.push({
        id: cy * cols + cx,
        cx,
        cy,
        x0: cx * clusterSize,
        y0: cy * clusterSize,
        x1: Math.min(grid.width - 1, (cx + 1) * clusterSize - 1),
        y1: Math.min(grid.height - 1, (cy + 1) * clusterSize - 1),
      });
    }
  }
  return clusters;
}

function addEdge(edges: EntranceEdges, from: number, to: number, cost: number, path: Point[]): void {
  const list = edges.get(from) ?? [];
  list.push({ to, cost, path });
  edges.set(from, list);
}

/** Scans every shared border (right and down neighbours) and records entrance pairs. */
function findEntrances(grid: Grid, clusters: Cluster[], clusterSize: number, edges: EntranceEdges): Entrance[] {
  const entrances: Entrance[] = [];
  const cols = Math.ceil(grid.width / clusterSize);
  const rows = Math.ceil(grid.height / clusterSize);

  const addEntrancePair = (a: Cluster, b: Cluster, pointA: Point, pointB: Point): void => {
    const entranceA: Entrance = { id: entrances.length, cluster: a.id, point: pointA };
    entrances.push(entranceA);
    const entranceB: Entrance = { id: entrances.length, cluster: b.id, point: pointB };
    entrances.push(entranceB);
    // Crossing the border is a single step in either direction.
    addEdge(edges, entranceA.id, entranceB.id, 1, [pointA, pointB]);
    addEdge(edges, entranceB.id, entranceA.id, 1, [pointB, pointA]);
  };

  for (const cluster of clusters) {
    if (cluster.cx + 1 < cols) {
      for (const [pointA, pointB] of borderEntrances(grid, cluster, clusters[cluster.id + 1], "vertical")) {
        addEntrancePair(cluster, clusters[cluster.id + 1], pointA, pointB);
      }
    }
    if (cluster.cy + 1 < rows) {
      for (const [pointA, pointB] of borderEntrances(grid, cluster, clusters[cluster.id + cols], "horizontal")) {
        addEntrancePair(cluster, clusters[cluster.id + cols], pointA, pointB);
      }
    }
  }
  return entrances;
}

/**
 * Walks the border between cluster `a` and its right ("vertical" border) or lower
 * ("horizontal" border) neighbour `b`, and returns the chosen crossing cell pairs.
 */
function borderEntrances(grid: Grid, a: Cluster, b: Cluster, border: "vertical" | "horizontal"): Array<[Point, Point]> {
  const vertical = border === "vertical";
  const offset = vertical ? Math.max(a.y0, b.y0) : Math.max(a.x0, b.x0);
  const length = vertical ? Math.min(a.y1, b.y1) - offset + 1 : Math.min(a.x1, b.x1) - offset + 1;
  const chosen: Array<[Point, Point]> = [];
  let run: Array<[Point, Point]> = [];

  const closeRun = (): void => {
    if (run.length === 0) {
      return;
    }
    if (run.length >= LONG_RUN) {
      chosen.push(run[0], run[run.length - 1]);
    } else {
      chosen.push(run[Math.floor(run.length / 2)]);
    }
    run = [];
  };

  for (let i = 0; i < length; i++) {
    const inA: Point = vertical ? { x: a.x1, y: offset + i } : { x: offset + i, y: a.y1 };
    const inB: Point = vertical ? { x: b.x0, y: inA.y } : { x: inA.x, y: b.y0 };
    if (grid.isWalkable(inA.x, inA.y) && grid.isWalkable(inB.x, inB.y)) {
      run.push([inA, inB]);
    } else {
      closeRun();
    }
  }
  closeRun();
  return chosen;
}

/** Precomputes paths between every pair of entrances inside each cluster. Returns total expansions. */
function connectEntrancesWithinClusters(grid: Grid, clusters: Cluster[], entrances: Entrance[], edges: EntranceEdges): number {
  let expanded = 0;
  for (const cluster of clusters) {
    const own = entrances.filter((entrance) => entrance.cluster === cluster.id);
    for (let i = 0; i < own.length; i++) {
      for (let j = i + 1; j < own.length; j++) {
        const local = searchInsideCluster(grid, own[i].point, own[j].point, cluster);
        expanded += local.expanded;
        if (local.path) {
          addEdge(edges, own[i].id, own[j].id, local.cost, local.path);
          addEdge(edges, own[j].id, own[i].id, local.cost, [...local.path].reverse());
        }
      }
    }
  }
  return expanded;
}

// ---------------------------------------------------------------------------------------------
// Querying
// ---------------------------------------------------------------------------------------------

/** Finds a path using the precomputed hierarchy. */
export function findHierarchicalPath(h: HierarchicalGraph, start: Point, goal: Point): HierarchicalResult {
  if (!h.grid.isWalkable(start.x, start.y) || !h.grid.isWalkable(goal.x, goal.y)) {
    return noPath(0, 0);
  }
  const startCluster = clusterAt(h, start);
  const goalCluster = clusterAt(h, goal);
  if (!startCluster || !goalCluster) {
    return noPath(0, 0);
  }

  let refineExpanded = 0;

  // Same cluster: a direct local search may beat going out through entrances.
  const direct = startCluster.id === goalCluster.id ? searchInsideCluster(h.grid, start, goal, startCluster) : null;
  if (direct) {
    refineExpanded += direct.expanded;
  }

  // Abstract graph = precomputed entrance graph + start and goal linked into their clusters.
  const { nodes, adjacency } = copyEntranceGraph(h);
  const startNode: AbstractNode = { id: "start", point: start, cluster: startCluster.id };
  const goalNode: AbstractNode = { id: "goal", point: goal, cluster: goalCluster.id };
  nodes.set(startNode.id, startNode);
  nodes.set(goalNode.id, goalNode);
  refineExpanded += linkToClusterEntrances(h, adjacency, startNode, startCluster, "outgoing");
  refineExpanded += linkToClusterEntrances(h, adjacency, goalNode, goalCluster, "incoming");

  const abstract = astar<AbstractNode>({
    start: startNode,
    goal: goalNode,
    key: (node) => node.id,
    neighbors: (node) => (adjacency.get(node.id) ?? []).map((edge) => ({ node: nodes.get(edge.to)!, cost: edge.cost })),
    heuristic: (node) => manhattan(node.point, goal),
  });

  let best: { path: Point[]; cost: number; clusters: number[] } | null = null;
  if (abstract.path) {
    best = {
      path: stitchConcretePath(abstract.path, adjacency),
      cost: abstract.cost,
      clusters: clustersAlong(abstract.path),
    };
  }
  if (direct?.path && (!best || direct.cost <= best.cost)) {
    best = { path: direct.path, cost: direct.cost, clusters: [startCluster.id] };
  }

  if (!best) {
    return noPath(abstract.expanded, refineExpanded);
  }
  return {
    path: best.path,
    cost: best.cost,
    clusterPath: best.clusters,
    abstractExpanded: abstract.expanded,
    refineExpanded,
    totalExpanded: abstract.expanded + refineExpanded,
  };
}

function noPath(abstractExpanded: number, refineExpanded: number): HierarchicalResult {
  return {
    path: null,
    cost: Infinity,
    clusterPath: [],
    abstractExpanded,
    refineExpanded,
    totalExpanded: abstractExpanded + refineExpanded,
  };
}

/** A per-query copy of the entrance graph, keyed by string ids so start/goal can be added. */
function copyEntranceGraph(h: HierarchicalGraph) {
  const nodes = new Map<string, AbstractNode>();
  const adjacency = new Map<string, AbstractEdge[]>();
  for (const entrance of h.entrances) {
    nodes.set(String(entrance.id), { id: String(entrance.id), point: entrance.point, cluster: entrance.cluster });
  }
  for (const [from, list] of h.edges) {
    adjacency.set(
      String(from),
      list.map((edge) => ({ to: String(edge.to), cost: edge.cost, path: edge.path })),
    );
  }
  return { nodes, adjacency };
}

function pushEdge(adjacency: Map<string, AbstractEdge[]>, from: string, edge: AbstractEdge): void {
  const list = adjacency.get(from) ?? [];
  list.push(edge);
  adjacency.set(from, list);
}

/**
 * Connects a query point to every reachable entrance of its cluster: "outgoing" edges for
 * the start, "incoming" edges for the goal. Returns the expansions spent.
 */
function linkToClusterEntrances(
  h: HierarchicalGraph,
  adjacency: Map<string, AbstractEdge[]>,
  node: AbstractNode,
  cluster: Cluster,
  direction: "outgoing" | "incoming",
): number {
  let expanded = 0;
  for (const entrance of h.entrances) {
    if (entrance.cluster !== cluster.id) {
      continue;
    }
    const local = searchInsideCluster(h.grid, node.point, entrance.point, cluster);
    expanded += local.expanded;
    if (!local.path) {
      continue;
    }
    if (direction === "outgoing") {
      pushEdge(adjacency, node.id, { to: String(entrance.id), cost: local.cost, path: local.path });
    } else {
      pushEdge(adjacency, String(entrance.id), { to: node.id, cost: local.cost, path: [...local.path].reverse() });
    }
  }
  return expanded;
}

/** Concatenates each abstract edge's stored grid path, dropping the duplicated joint cells. */
function stitchConcretePath(abstractPath: AbstractNode[], adjacency: Map<string, AbstractEdge[]>): Point[] {
  const concrete: Point[] = [];
  for (let i = 0; i < abstractPath.length - 1; i++) {
    const next = abstractPath[i + 1].id;
    const edge = (adjacency.get(abstractPath[i].id) ?? []).find((candidate) => candidate.to === next)!;
    concrete.push(...(i === 0 ? edge.path : edge.path.slice(1)));
  }
  return concrete;
}

/** The sequence of distinct clusters an abstract path passes through. */
function clustersAlong(abstractPath: AbstractNode[]): number[] {
  const clusters: number[] = [];
  for (const node of abstractPath) {
    if (clusters[clusters.length - 1] !== node.cluster) {
      clusters.push(node.cluster);
    }
  }
  return clusters;
}

function clusterAt(h: HierarchicalGraph, point: Point): Cluster | undefined {
  return h.clusters.find((c) => point.x >= c.x0 && point.x <= c.x1 && point.y >= c.y0 && point.y <= c.y1);
}

/** Plain A* restricted to the cells of one cluster. */
function searchInsideCluster(grid: Grid, start: Point, goal: Point, cluster: Cluster): LocalPath {
  const insideCluster = (p: Point) => p.x >= cluster.x0 && p.x <= cluster.x1 && p.y >= cluster.y0 && p.y <= cluster.y1;
  const result = astar<Point>({
    start,
    goal,
    key: (p) => grid.index(p.x, p.y),
    neighbors: (p) =>
      grid
        .neighbors4(p)
        .filter(insideCluster)
        .map((node) => ({ node, cost: 1 })),
    heuristic: (p) => manhattan(p, goal),
  });
  return { path: result.path, cost: result.cost, expanded: result.expanded };
}
