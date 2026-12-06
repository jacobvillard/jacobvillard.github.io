import { generateScenario } from "@/lib/pathfinding";

export type LoaderPhase = "exploring" | "reconstructing" | "complete";

export interface AStarLoaderRendererOptions {
  cols?: number;
  rows?: number;
  cellGap?: number;
  seed?: number;
  stepsPerSecond?: number;
  reducedMotion?: boolean;
  onPhase?: (phase: LoaderPhase) => void;
}

type CellRect = { x: number; y: number; size: number };

const readRgb = (name: string, fallback: string): string => {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
};

/** A dependency-free, canvas-rendered visualisation of a genuine A* search. */
export class AStarLoaderRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly cols: number;
  private readonly rows: number;
  private readonly gap: number;
  private readonly stepsPerSecond: number;
  private readonly reducedMotion: boolean;
  private readonly onPhase?: (phase: LoaderPhase) => void;
  private readonly observer: ResizeObserver | null;
  private seed: number;
  private running = false;
  private destroyed = false;
  private frame = 0;
  private lastTime = 0;
  private accumulator = 0;
  private phase: LoaderPhase = "exploring";
  private phaseStartedAt = 0;
  private openedCount = 0;
  private exploredCount = 0;
  private pathCount = 0;
  private opacity = 1;
  private rects: CellRect[] = [];
  private scenario!: ReturnType<typeof generateScenario>;
  private openedAt = new Map<number, number>();
  private exploredAt = new Map<number, number>();
  private raised = "24 27 24";
  private line = "233 235 230";
  private fg = "232 234 228";
  private signal = "93 242 162";
  private path = "242 184 75";

  /** The solved route; generateScenario always returns a solvable map, but the type allows null. */
  private get route() {
    return this.scenario.result.path ?? [];
  }

  constructor(canvas: HTMLCanvasElement, options: AStarLoaderRendererOptions = {}) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available.");
    this.canvas = canvas;
    this.context = context;
    this.cols = options.cols ?? 18;
    this.rows = options.rows ?? 10;
    this.gap = options.cellGap ?? 2;
    this.stepsPerSecond = options.stepsPerSecond ?? Math.max(50, Math.round((this.cols * this.rows) / 2.5));
    this.reducedMotion = options.reducedMotion ?? false;
    this.onPhase = options.onPhase;
    this.seed = options.seed ?? Math.floor(Math.random() * 0x7fffffff);
    this.readColours();
    this.makeScenario();
    this.observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.resize());
    this.observer?.observe(canvas);
    this.resize();
    if (this.reducedMotion) {
      this.openedCount = this.scenario.result.opened.length;
      this.exploredCount = this.scenario.result.explored.length;
      this.pathCount = this.route.length;
      this.setPhase("complete"); // emits onPhase, so status text reads "Ready" rather than "Exploring"
      this.draw();
    }
  }

  start(): void {
    if (this.destroyed || this.reducedMotion || this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  setRunning(running: boolean): void {
    if (running) this.start();
    else this.stop();
  }

  resize(): void {
    if (this.destroyed) return;
    const bounds = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(bounds.width * dpr));
    const height = Math.max(1, Math.round(bounds.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = Math.max(
      1,
      Math.floor(
        Math.min((bounds.width - (this.cols - 1) * this.gap) / this.cols, (bounds.height - (this.rows - 1) * this.gap) / this.rows),
      ),
    );
    const gridWidth = cell * this.cols + this.gap * (this.cols - 1);
    const gridHeight = cell * this.rows + this.gap * (this.rows - 1);
    const originX = Math.floor((bounds.width - gridWidth) / 2);
    const originY = Math.floor((bounds.height - gridHeight) / 2);
    this.rects = new Array(this.cols * this.rows);
    for (let y = 0; y < this.rows; y += 1)
      for (let x = 0; x < this.cols; x += 1)
        this.rects[y * this.cols + x] = { x: originX + x * (cell + this.gap), y: originY + y * (cell + this.gap), size: cell };
    this.draw();
  }

  finish(): Promise<void> {
    if (this.destroyed || this.reducedMotion) return Promise.resolve();
    // Take ownership of the animation loop so the resolve fade never creates
    // a second concurrent requestAnimationFrame chain.
    this.stop();
    this.openedCount = this.scenario.result.opened.length;
    this.exploredCount = this.scenario.result.explored.length;
    this.pathCount = this.route.length;
    this.setPhase("complete");
    const startedAt = performance.now();
    return new Promise((resolve) => {
      const fade = (now: number) => {
        if (this.destroyed) return resolve();
        this.opacity = Math.max(0, 1 - (now - startedAt) / 320);
        this.draw();
        if (this.opacity > 0) requestAnimationFrame(fade);
        else resolve();
      };
      requestAnimationFrame(fade);
    });
  }

  destroy(): void {
    this.destroyed = true;
    this.stop();
    this.observer?.disconnect();
  }

  private tick = (now: number): void => {
    if (!this.running || this.destroyed) return;
    const elapsed = Math.min(100, now - this.lastTime);
    this.lastTime = now;
    let changed = false;
    if (this.phase === "exploring") {
      this.accumulator += (elapsed * this.stepsPerSecond) / 1000;
      const steps = Math.floor(this.accumulator);
      if (steps) {
        this.accumulator -= steps;
        this.advanceSearch(steps, now);
        changed = true;
      }
    } else if (this.phase === "reconstructing") {
      const count = Math.min(this.route.length, Math.floor((now - this.phaseStartedAt) / 25) + 1);
      if (count !== this.pathCount) {
        this.pathCount = count;
        changed = true;
      }
      if (this.pathCount === this.route.length) this.setPhase("complete", now);
    } else {
      const age = now - this.phaseStartedAt;
      this.opacity = age <= 700 ? 1 : Math.max(0, 1 - (age - 700) / 260);
      changed = true;
      if (age >= 960) this.makeScenario(now);
    }
    if (changed) this.draw(now);
    this.frame = requestAnimationFrame(this.tick);
  };

  private advanceSearch(steps: number, now: number): void {
    const result = this.scenario.result;
    const target = Math.min(result.explored.length, this.exploredCount + steps);
    while (this.openedCount < result.opened.length && this.openedCount < target + 2) {
      const point = result.opened[this.openedCount++];
      this.openedAt.set(point.y * this.cols + point.x, now);
    }
    while (this.exploredCount < target) {
      const point = result.explored[this.exploredCount++];
      this.exploredAt.set(point.y * this.cols + point.x, now);
    }
    if (this.exploredCount === result.explored.length) this.setPhase("reconstructing", now);
  }

  private makeScenario(now = performance.now()): void {
    this.scenario = generateScenario({ width: this.cols, height: this.rows, wallDensity: 0.18, seed: this.seed++ });
    this.openedAt.clear();
    this.exploredAt.clear();
    this.openedCount = 0;
    this.exploredCount = 0;
    this.pathCount = 0;
    this.opacity = 1;
    this.accumulator = 0;
    this.setPhase("exploring", now);
  }

  private setPhase(phase: LoaderPhase, now = performance.now()): void {
    if (this.phase !== phase) this.onPhase?.(phase);
    this.phase = phase;
    this.phaseStartedAt = now;
  }

  private draw(now = performance.now()): void {
    const bounds = this.canvas.getBoundingClientRect();
    const context = this.context;
    context.clearRect(0, 0, bounds.width, bounds.height);
    context.globalAlpha = this.opacity;
    const grid = this.scenario.grid;
    for (let y = 0; y < this.rows; y += 1)
      for (let x = 0; x < this.cols; x += 1) {
        const index = y * this.cols + x;
        const rect = this.rects[index];
        if (!rect) continue;
        if (!grid.isWalkable(x, y)) {
          context.fillStyle = `rgb(${this.raised})`;
          context.fillRect(rect.x + 1, rect.y + 1, Math.max(0, rect.size - 2), Math.max(0, rect.size - 2));
          continue;
        }
        const exploredAt = this.exploredAt.get(index);
        const openedAt = this.openedAt.get(index);
        if (exploredAt !== undefined) {
          const blend = Math.min(1, (now - exploredAt) / 110);
          context.fillStyle = `rgb(${this.signal} / ${0.28 - blend * 0.16})`;
        } else if (openedAt !== undefined) context.fillStyle = `rgb(${this.signal} / 0.28)`;
        else context.fillStyle = `rgb(${this.line} / 0.06)`;
        context.fillRect(rect.x, rect.y, rect.size, rect.size);
      }
    const path = this.route;
    if (this.pathCount) {
      context.strokeStyle = `rgb(${this.path})`;
      context.lineWidth = 1;
      context.beginPath();
      for (let i = 0; i < this.pathCount; i += 1) {
        const point = path[path.length - 1 - i];
        const rect = this.rects[point.y * this.cols + point.x];
        if (i) context.lineTo(rect.x + rect.size / 2, rect.y + rect.size / 2);
        else context.moveTo(rect.x + rect.size / 2, rect.y + rect.size / 2);
      }
      context.stroke();
      context.fillStyle = `rgb(${this.path})`;
      for (let i = 0; i < this.pathCount; i += 1) {
        const point = path[path.length - 1 - i];
        const rect = this.rects[point.y * this.cols + point.x];
        context.fillRect(rect.x + rect.size * 0.25, rect.y + rect.size * 0.25, rect.size * 0.5, rect.size * 0.5);
      }
    }
    const start = this.scenario.start;
    const goal = this.scenario.goal;
    const startRect = this.rects[start.y * this.cols + start.x];
    const goalRect = this.rects[goal.y * this.cols + goal.x];
    context.fillStyle = `rgb(${this.fg})`;
    context.fillRect(startRect.x + startRect.size * 0.2, startRect.y + startRect.size * 0.2, startRect.size * 0.6, startRect.size * 0.6);
    context.strokeStyle = `rgb(${this.path})`;
    context.lineWidth = 1;
    context.strokeRect(goalRect.x + 1, goalRect.y + 1, Math.max(0, goalRect.size - 2), Math.max(0, goalRect.size - 2));
    if (this.phase !== "exploring") {
      context.fillStyle = `rgb(${this.path})`;
      context.fillRect(goalRect.x + goalRect.size * 0.25, goalRect.y + goalRect.size * 0.25, goalRect.size * 0.5, goalRect.size * 0.5);
    }
    context.globalAlpha = 1;
  }

  private readColours(): void {
    this.raised = readRgb("--raised", this.raised);
    this.line = readRgb("--line", this.line);
    this.fg = readRgb("--fg", this.fg);
    this.signal = readRgb("--signal", this.signal);
    this.path = readRgb("--path", this.path);
  }
}
