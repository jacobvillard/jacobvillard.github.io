import {
  buildHierarchy,
  findGridPath,
  findHierarchicalPath,
  Grid,
  generateScenario,
  mulberry32,
  randomInt,
  type HierarchicalGraph,
  type Point,
} from "@/lib/pathfinding";

export type Favour = "astar" | "hpa";

export interface PickedMap {
  grid: Grid;
  start: Point;
  goal: Point;
  /** The map's cluster graph, already built while picking, so the lab can reuse it. */
  hierarchy: HierarchicalGraph;
  /** Which algorithm the layout was generated to favour. */
  favour: Favour;
  /** Whether the node-expansion counts actually came out in that algorithm's favour. */
  favoured: boolean;
  flatExpanded: number;
  hpaExpanded: number;
}

/**
 * Open fields: few walls, so flat A* walks almost straight to the goal while hierarchical A*
 * still pays for inserting start and goal into the abstract graph and refining every hop.
 */
function openField(width: number, height: number, seed: number) {
  const scenario = generateScenario({ width, height, seed, wallDensity: 0.1 + mulberry32(seed)() * 0.08, minDistanceRatio: 0.7 });
  return { grid: scenario.grid, start: scenario.start, goal: scenario.goal };
}

/**
 * Barriers: long walls across the direct line, each with a narrow gap at the far end from the
 * last one. The Manhattan heuristic keeps pulling flat A* into the dead end behind each wall, so
 * it floods those pockets; hierarchical A* plans over clusters first and refines only along the route.
 */
function barriers(width: number, height: number, seed: number) {
  const rng = mulberry32(seed);
  const grid = new Grid(width, height);
  // Walls run across the shorter side; on square grids either way.
  const vertical = width === height ? rng() < 0.5 : width > height;
  const span = vertical ? width : height;
  const across = vertical ? height : width;
  const count = Math.max(2, Math.round(span / (span < 30 ? 5 + rng() * 2 : 8 + rng() * 4)));
  const gapSize = 2;
  let gapAtEnd = rng() < 0.5;
  for (let i = 1; i <= count; i++) {
    const at = Math.round((i * span) / (count + 1)) + randomInt(rng, -1, 2);
    const margin = randomInt(rng, 0, 3);
    const gapStart = gapAtEnd ? across - gapSize - margin : margin;
    for (let t = 0; t < across; t++) {
      if (t >= gapStart && t < gapStart + gapSize) continue;
      const x = vertical ? at : t;
      const y = vertical ? t : at;
      if (grid.inBounds(x, y)) grid.setWall(x, y, true);
    }
    gapAtEnd = !gapAtEnd;
  }
  // A little scatter so it doesn't look ruled.
  const scatter = Math.floor(width * height * 0.04);
  for (let n = 0; n < scatter; n++) grid.setWall(randomInt(rng, 0, width), randomInt(rng, 0, height), true);
  // Start and goal at opposite ends, in the middle half across, so the straight line is blocked.
  const mid = () => randomInt(rng, Math.floor(across / 4), Math.ceil((3 * across) / 4));
  const start = vertical ? { x: 0, y: mid() } : { x: mid(), y: 0 };
  const goal = vertical ? { x: width - 1, y: mid() } : { x: mid(), y: height - 1 };
  grid.setWall(start.x, start.y, false);
  grid.setWall(goal.x, goal.y, false);
  return { grid, start, goal };
}

/**
 * Generates a map designed to favour `favour`, trying derived seeds until the node-expansion
 * counts agree (or returning the closest attempt). Expansions are the proxy because they are
 * deterministic; the lab still measures and shows real times, which can disagree on any machine.
 */
export function pickMap(opts: {
  width: number;
  height: number;
  clusterSize: number;
  seed: number;
  favour: Favour;
  attempts?: number;
}): PickedMap {
  const attempts = opts.attempts ?? 24;
  let best: PickedMap | null = null;
  let bestMargin = -Infinity;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const seed = (opts.seed * 7919 + attempt * 104729) >>> 0;
    const layout = opts.favour === "astar" ? openField(opts.width, opts.height, seed) : barriers(opts.width, opts.height, seed);
    const flat = findGridPath(layout.grid, layout.start, layout.goal);
    if (flat.path === null) continue;
    const hierarchy = buildHierarchy(layout.grid, opts.clusterSize);
    const hpa = findHierarchicalPath(hierarchy, layout.start, layout.goal);
    if (hpa.path === null) continue;
    // Positive margin = the favoured side expands fewer nodes, as a fraction of the other side.
    const [mine, theirs] = opts.favour === "astar" ? [flat.expanded, hpa.totalExpanded] : [hpa.totalExpanded, flat.expanded];
    const margin = (theirs - mine) / Math.max(1, theirs);
    const candidate: PickedMap = {
      ...layout,
      hierarchy,
      favour: opts.favour,
      favoured: margin > 0,
      flatExpanded: flat.expanded,
      hpaExpanded: hpa.totalExpanded,
    };
    if (margin > bestMargin) {
      best = candidate;
      bestMargin = margin;
    }
    if (margin >= 0.25) return candidate;
  }
  if (best) return best;
  // Nothing solvable (practically unreachable): fall back to the plain generator.
  const s = generateScenario({ width: opts.width, height: opts.height, seed: opts.seed });
  return {
    grid: s.grid,
    start: s.start,
    goal: s.goal,
    hierarchy: buildHierarchy(s.grid, opts.clusterSize),
    favour: opts.favour,
    favoured: false,
    flatExpanded: 0,
    hpaExpanded: 0,
  };
}
