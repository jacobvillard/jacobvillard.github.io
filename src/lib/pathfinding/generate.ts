import { findGridPath, Grid, type GridSearchResult, type Point, manhattan } from "./grid";
import { mulberry32, randomInt } from "./random";

/** A reproducible, solvable grid used by pathfinding demos. */
export interface GeneratedScenario {
  grid: Grid;
  start: Point;
  goal: Point;
  result: GridSearchResult;
  seed: number;
}

/**
 * Generates a deterministic maze-like obstacle field and solves it. It retries
 * derived seeds until it finds a route, then falls back to an empty grid.
 */
export function generateScenario(opts: {
  width: number;
  height: number;
  wallDensity?: number;
  seed?: number;
  minDistanceRatio?: number;
  maxAttempts?: number;
}): GeneratedScenario {
  const density = opts.wallDensity ?? 0.28;
  if (density < 0 || density > 0.45) throw new Error("wallDensity must be between 0 and 0.45.");
  const seed = opts.seed ?? 0xc0ffee;
  const attempts = opts.maxAttempts ?? 24;
  const minDistance = (opts.minDistanceRatio ?? 0.6) * (opts.width + opts.height - 2);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const attemptSeed = (seed + Math.imul(attempt, 0x9e3779b9)) >>> 0;
    const rng = mulberry32(attemptSeed);
    const grid = new Grid(opts.width, opts.height);
    const targetWalls = Math.floor(opts.width * opts.height * density);
    let placed = 0;
    while (placed < targetWalls) {
      const x = randomInt(rng, 0, opts.width);
      const y = randomInt(rng, 0, opts.height);
      const horizontal = rng() < 0.5;
      const length = rng() < 0.42 ? randomInt(rng, 2, 5) : 1;
      for (let n = 0; n < length && placed < targetWalls; n++) {
        const px = x + (horizontal ? n : 0);
        const py = y + (horizontal ? 0 : n);
        if (grid.inBounds(px, py) && grid.isWalkable(px, py)) {
          grid.setWall(px, py, true);
          placed++;
        }
      }
    }
    const start = pickEndpoint(grid, rng, true);
    const goal = pickEndpoint(grid, rng, false);
    grid.setWall(start.x, start.y, false);
    grid.setWall(goal.x, goal.y, false);
    const result = findGridPath(grid, start, goal);
    if (result.path !== null && (manhattan(start, goal) >= minDistance || attempt === attempts - 1))
      return { grid, start, goal, result, seed };
  }
  const grid = new Grid(opts.width, opts.height);
  const start = { x: 0, y: 0 };
  const goal = { x: opts.width - 1, y: opts.height - 1 };
  return { grid, start, goal, result: findGridPath(grid, start, goal), seed };
}

function pickEndpoint(grid: Grid, rng: () => number, nearStart: boolean): Point {
  const xRange = Math.max(1, Math.ceil(grid.width / 3));
  const yRange = Math.max(1, Math.ceil(grid.height / 3));
  const x = nearStart ? randomInt(rng, 0, xRange) : randomInt(rng, grid.width - xRange, grid.width);
  const y = nearStart ? randomInt(rng, 0, yRange) : randomInt(rng, grid.height - yRange, grid.height);
  return { x, y };
}
