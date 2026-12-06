import { mulberry32 } from "@/lib/pathfinding";
import { clamp, damp, distance3, easeInOutSine, easeOutCubic, project, rotateYawPitch, vec3 } from "./math3d";
import { createLatticeGraph, pickRoute, searchLattice, type LatticeGraph, type LatticeSearch } from "./graph";

export interface LatticeRendererOptions {
  seed?: number;
  nodeCount?: number;
  reducedMotion?: boolean;
  /** Horizontal placement of the lattice centre, as a fraction of canvas width. */
  centreX?: number;
  /** Called once, after the first frame is drawn (the host fades the canvas in then). */
  onFirstFrame?: () => void;
}

/**
 * Animation state machine, driven by elapsed seconds (never by frame count):
 *
 *   intro ──► search ──► route ──► hold ──► search (new route) ...
 *
 *  intro   nodes grow outwards from the centre, edges draw in behind them
 *  search  nodes light up in the exact order A* expanded them
 *  route   an amber pulse travels the optimal path at constant world speed
 *  hold    the trail fades, then a new start/goal pair is chosen
 */
type Phase = "intro" | "search" | "route" | "hold";

const INTRO_SECONDS = 1.6;
const HOLD_SECONDS = 1.6;
const ROUTE_SPEED = 0.9; // world units per second
const CAMERA_DISTANCE = 4.2;
const IDLE_ROTATION = (Math.PI * 2) / 90; // one revolution per 90 s
const POINTER_TILT = 0.17; // ≈ 10° maximum camera offset

interface Palette {
  line: string;
  fg: string;
  signal: string;
  path: string;
}

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    line: read("--line", "233 235 230"),
    fg: read("--fg", "232 234 228"),
    signal: read("--signal", "93 242 162"),
    path: read("--path", "242 184 75"),
  };
}

/**
 * Draws a slowly rotating 3D graph with Canvas 2D and runs real A* searches
 * across it. All per-node buffers are preallocated typed arrays, so the hot
 * loop does no allocation beyond colour strings.
 */
export class LatticeRenderer {
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly graph: LatticeGraph;
  private readonly reduced: boolean;
  private readonly rng: () => number;
  private readonly centreXFraction: number;
  private palette: Palette;

  // Projected node buffers (screen x/y, perspective scale, rotated z).
  private readonly sx: Float32Array;
  private readonly sy: Float32Array;
  private readonly scale: Float32Array;
  private readonly depth: Float32Array;
  /** Seconds into the intro at which each node appears (by distance from centre). */
  private readonly appearAt: Float32Array;
  /** Time each node was expanded in the current search (−1 = not expanded). */
  private readonly expandedAt: Float32Array;

  private width = 1;
  private height = 1;
  private dpr = 1;

  private raf = 0;
  private running = false;
  private destroyed = false;
  private lastTime = 0;
  private time = 0;
  private phase: Phase = "intro";
  private phaseStart = 0;

  private yaw = 0.4;
  private pitch = -0.2;
  private pointerX = 0;
  private pointerY = 0;
  private tiltX = 0;
  private tiltY = 0;

  private search: LatticeSearch;
  private searchDuration = 1;
  private routeLengths: number[] = [];
  private routeTotal = 0;

  private readonly onFirstFrame?: () => void;
  private drewFirstFrame = false;

  constructor(private readonly canvas: HTMLCanvasElement, options: LatticeRendererOptions = {}) {
    this.ctx = canvas.getContext("2d");
    const seed = options.seed ?? 7;
    this.reduced = options.reducedMotion ?? false;
    this.centreXFraction = options.centreX ?? 0.5;
    // Set before resize() below, which draws the first frame.
    this.onFirstFrame = options.onFirstFrame;
    this.rng = mulberry32(seed ^ 0x5bd1e995);
    this.graph = createLatticeGraph(seed, options.nodeCount ?? 140);
    this.palette = readPalette();

    const n = this.graph.nodes.length;
    this.sx = new Float32Array(n);
    this.sy = new Float32Array(n);
    this.scale = new Float32Array(n);
    this.depth = new Float32Array(n);
    this.expandedAt = new Float32Array(n).fill(-1);
    this.appearAt = new Float32Array(n);
    this.graph.nodes.forEach((node, i) => {
      this.appearAt[i] = Math.sqrt(node.x * node.x + node.y * node.y + node.z * node.z) * 0.85;
    });

    this.search = this.newSearch();
    if (this.reduced) {
      this.phase = "hold";
      this.time = 0;
      this.phaseStart = -HOLD_SECONDS * 0.2;
    }
    this.resize();
  }

  /** Measures the canvas CSS size and resizes the backing store (DPR ≤ 1.75). */
  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.palette = readPalette();
    this.draw();
  }

  /** Pointer position normalised to −1..1 over the canvas; tilts the camera slightly. */
  setPointer(nx: number, ny: number): void {
    this.pointerX = clamp(nx, -1, 1);
    this.pointerY = clamp(ny, -1, 1);
  }

  setRunning(running: boolean): void {
    if (running) this.start();
    else this.stop();
  }

  start(): void {
    if (this.running || this.destroyed || this.reduced) return;
    this.running = true;
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy(): void {
    this.stop();
    this.destroyed = true;
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    // Clamp dt so a backgrounded tab doesn't fast-forward the animation.
    const dt = Math.min((now - this.lastTime) / 1000, 1 / 20);
    this.lastTime = now;
    this.time += dt;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  private update(dt: number): void {
    this.yaw += IDLE_ROTATION * dt;
    this.tiltX = damp(this.tiltX, this.pointerX * POINTER_TILT, 0.35, dt);
    this.tiltY = damp(this.tiltY, this.pointerY * POINTER_TILT, 0.35, dt);

    const age = this.time - this.phaseStart;
    if (this.phase === "intro" && age >= INTRO_SECONDS) this.enter("search");
    else if (this.phase === "search" && age >= this.searchDuration) this.enter("route");
    else if (this.phase === "route" && age >= this.routeTotal / ROUTE_SPEED) this.enter("hold");
    else if (this.phase === "hold" && age >= HOLD_SECONDS) {
      this.search = this.newSearch();
      this.enter("search");
    }
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.phaseStart = this.time;
    if (phase === "search") {
      // Schedule each expansion at its real A* order, spread over the search phase.
      this.expandedAt.fill(-1);
      const order = this.search.expandOrder;
      this.searchDuration = clamp(order.length * 0.018, 0.5, 1.3);
      order.forEach((id, i) => {
        this.expandedAt[id] = this.time + (i / Math.max(1, order.length - 1)) * this.searchDuration;
      });
    }
  }

  private newSearch(): LatticeSearch {
    const { start, goal } = pickRoute(this.graph, this.rng);
    const search = searchLattice(this.graph, start, goal);
    const path = search.path ?? [start];
    this.routeLengths = [0];
    for (let i = 1; i < path.length; i++) {
      this.routeLengths.push(this.routeLengths[i - 1] + distance3(this.graph.nodes[path[i - 1]], this.graph.nodes[path[i]]));
    }
    this.routeTotal = Math.max(0.001, this.routeLengths[this.routeLengths.length - 1]);
    return search;
  }

  private projectAll(): void {
    const rotated = vec3();
    const screen = { x: 0, y: 0 };
    const centreX = this.width * this.centreXFraction;
    const centreY = this.height * 0.5;
    const unit = Math.min(this.width, this.height) * 0.4;
    const yaw = this.yaw + this.tiltX;
    const pitch = this.pitch + this.tiltY;
    for (let i = 0; i < this.graph.nodes.length; i++) {
      rotateYawPitch(this.graph.nodes[i], yaw, pitch, rotated);
      this.scale[i] = project(rotated, CAMERA_DISTANCE, centreX, centreY, unit, screen);
      this.sx[i] = screen.x;
      this.sy[i] = screen.y;
      this.depth[i] = rotated.z; // −1 (far) .. +1 (near)
    }
  }

  /** 0 (far) .. 1 (near) depth cue used for alpha and size. */
  private nearness(i: number): number {
    return (this.depth[i] + 1) * 0.5;
  }

  /** Intro progress for node i: 0 hidden → 1 fully shown. */
  private appear(i: number): number {
    if (this.phase !== "intro") return 1;
    return easeOutCubic((this.time - this.appearAt[i]) / 0.6);
  }

  private draw(): void {
    const ctx = this.ctx;
    if (!ctx || this.destroyed) return;
    this.projectAll();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawEdges(ctx);
    this.drawRoute(ctx);
    this.drawNodes(ctx);
    this.drawEndpoints(ctx);

    if (!this.drewFirstFrame) {
      this.drewFirstFrame = true;
      this.onFirstFrame?.();
    }
  }

  private drawEdges(ctx: CanvasRenderingContext2D): void {
    // Three depth buckets → three stroke calls instead of one per edge.
    const { line } = this.palette;
    const buckets = [0.035, 0.07, 0.12];
    ctx.lineWidth = 1;
    for (let b = 0; b < buckets.length; b++) {
      ctx.strokeStyle = `rgb(${line} / ${buckets[b]})`;
      ctx.beginPath();
      for (const edge of this.graph.edges) {
        const near = (this.nearness(edge.a) + this.nearness(edge.b)) * 0.5;
        if (Math.min(2, Math.floor(near * 3)) !== b) continue;
        const reveal = Math.min(this.appear(edge.a), this.appear(edge.b));
        if (reveal <= 0.02) continue;
        const ax = this.sx[edge.a];
        const ay = this.sy[edge.a];
        // During the intro, edges extend from endpoint a towards b.
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + (this.sx[edge.b] - ax) * reveal, ay + (this.sy[edge.b] - ay) * reveal);
      }
      ctx.stroke();
    }
  }

  private drawNodes(ctx: CanvasRenderingContext2D): void {
    const { fg, signal } = this.palette;
    for (let i = 0; i < this.graph.nodes.length; i++) {
      const shown = this.appear(i);
      if (shown <= 0 || this.scale[i] <= 0) continue;
      const near = this.nearness(i);
      const size = (1 + near * 1.3) * shown;

      // Explored glow: bright when A* closes the node, settling to a faint tint.
      const at = this.expandedAt[i];
      let explored = 0;
      if (at >= 0 && this.time >= at && this.phase !== "intro") {
        explored = 0.3 + 0.7 * Math.exp(-(this.time - at) * 3.2);
        if (this.phase === "hold") explored *= 1 - easeInOutSine((this.time - this.phaseStart) / HOLD_SECONDS);
      }

      if (explored > 0.01) {
        ctx.fillStyle = `rgb(${signal} / ${(0.35 + 0.6 * explored) * shown})`;
        ctx.fillRect(this.sx[i] - size, this.sy[i] - size, size * 2, size * 2);
      } else {
        ctx.fillStyle = `rgb(${fg} / ${(0.18 + near * 0.5) * shown})`;
        ctx.fillRect(this.sx[i] - size * 0.75, this.sy[i] - size * 0.75, size * 1.5, size * 1.5);
      }
    }
  }

  /** Path polyline up to the pulse head, plus a soft head marker. */
  private drawRoute(ctx: CanvasRenderingContext2D): void {
    const path = this.search.path;
    if (!path || path.length < 2 || this.phase === "intro" || this.phase === "search") return;
    const age = this.time - this.phaseStart;
    const travelled = this.phase === "route" ? age * ROUTE_SPEED : this.routeTotal;
    const fade = this.phase === "hold" ? 1 - easeInOutSine(age / HOLD_SECONDS) : 1;
    const { path: amber } = this.palette;

    ctx.strokeStyle = `rgb(${amber} / ${0.85 * fade})`;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(this.sx[path[0]], this.sy[path[0]]);
    let headX = this.sx[path[0]];
    let headY = this.sy[path[0]];
    for (let i = 1; i < path.length; i++) {
      const segStart = this.routeLengths[i - 1];
      const segEnd = this.routeLengths[i];
      if (travelled <= segStart) break;
      const t = clamp((travelled - segStart) / (segEnd - segStart));
      headX = this.sx[path[i - 1]] + (this.sx[path[i]] - this.sx[path[i - 1]]) * t;
      headY = this.sy[path[i - 1]] + (this.sy[path[i]] - this.sy[path[i - 1]]) * t;
      ctx.lineTo(headX, headY);
    }
    ctx.stroke();

    if (this.phase === "route") {
      const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 14);
      glow.addColorStop(0, `rgb(${amber} / 0.55)`);
      glow.addColorStop(1, `rgb(${amber} / 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(headX - 14, headY - 14, 28, 28);
      ctx.fillStyle = `rgb(${amber})`;
      ctx.fillRect(headX - 1.5, headY - 1.5, 3, 3);
    }
  }

  private drawEndpoints(ctx: CanvasRenderingContext2D): void {
    if (this.phase === "intro") return;
    const { fg, path } = this.palette;
    const fade = this.phase === "hold" ? 1 - easeInOutSine((this.time - this.phaseStart) / HOLD_SECONDS) : 1;
    const ring = (id: number, colour: string) => {
      ctx.strokeStyle = `rgb(${colour} / ${0.9 * fade})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(this.sx[id] - 4.5, this.sy[id] - 4.5, 9, 9);
    };
    ring(this.search.start, fg);
    ring(this.search.goal, path);
  }
}
