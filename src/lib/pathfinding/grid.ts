import { astar } from "./astar";

/** An integer grid coordinate. */
export interface Point {
  x: number;
  y: number;
}

/** A rectangular 4-connected grid. A nonzero wall byte is blocked. */
export class Grid {
  public readonly width: number;
  public readonly height: number;
  private readonly walls: Uint8Array;

  /** Creates an empty grid, or copies exactly `width * height` wall bytes. */
  public constructor(width: number, height: number, walls?: Uint8Array) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0)
      throw new Error("Grid dimensions must be positive integers.");
    if (walls !== undefined && walls.length !== width * height) throw new Error("Wall array has the wrong size.");
    this.width = width;
    this.height = height;
    this.walls = walls ? new Uint8Array(walls) : new Uint8Array(width * height);
  }

  /** Converts a coordinate to its row-major index. */
  public index(x: number, y: number): number {
    return y * this.width + x;
  }
  /** Returns whether a coordinate lies on the grid. */
  public inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
  /** Returns whether an in-bounds cell is not a wall. */
  public isWalkable(x: number, y: number): boolean {
    return this.inBounds(x, y) && this.walls[this.index(x, y)] === 0;
  }
  /** Sets an in-bounds cell's wall state. */
  public setWall(x: number, y: number, wall: boolean): void {
    if (!this.inBounds(x, y)) throw new Error("Cell is out of bounds.");
    this.walls[this.index(x, y)] = wall ? 1 : 0;
  }
  /** Toggles and returns an in-bounds cell's new wall state. */
  public toggleWall(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) throw new Error("Cell is out of bounds.");
    const i = this.index(x, y);
    this.walls[i] = this.walls[i] ? 0 : 1;
    return this.walls[i] === 1;
  }
  /** Gets walkable neighbours in deterministic North, East, South, West order. */
  public neighbors4(point: Point): Point[] {
    const candidates = [
      { x: point.x, y: point.y - 1 },
      { x: point.x + 1, y: point.y },
      { x: point.x, y: point.y + 1 },
      { x: point.x - 1, y: point.y },
    ];
    return candidates.filter((p) => this.isWalkable(p.x, p.y));
  }
  /** Makes an independent copy of this grid and its walls. */
  public clone(): Grid {
    return new Grid(this.width, this.height, this.walls);
  }
}

/** Returns the 4-directional Manhattan HCost between two points. */
export const manhattan = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Result of a grid A* search, including animation-friendly event order. */
export interface GridSearchResult {
  path: Point[] | null;
  cost: number;
  explored: Point[];
  opened: Point[];
  expanded: number;
}

/** Finds a unit-cost four-directional path with Manhattan-heuristic A*. */
export function findGridPath(grid: Grid, start: Point, goal: Point): GridSearchResult {
  const explored: Point[] = [];
  const opened: Point[] = [];
  const openedKeys = new Set<string>();
  if (!grid.isWalkable(start.x, start.y) || !grid.isWalkable(goal.x, goal.y)) {
    return { path: null, cost: Infinity, explored, opened, expanded: 0 };
  }
  const result = astar<Point>({
    start,
    goal,
    key: (p) => grid.index(p.x, p.y),
    neighbors: (p) => grid.neighbors4(p).map((node) => ({ node, cost: 1 })),
    heuristic: (p) => manhattan(p, goal),
    onStep: (event) => {
      if (event.type === "expand") explored.push(event.node);
      else {
        const key = `${event.node.x},${event.node.y}`;
        if (!openedKeys.has(key)) {
          openedKeys.add(key);
          opened.push(event.node);
        }
      }
    },
  });
  return { path: result.path, cost: result.cost, explored, opened, expanded: result.expanded };
}
