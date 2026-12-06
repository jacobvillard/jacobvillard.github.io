import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { buildHierarchy, findGridPath, findHierarchicalPath, Grid, type HierarchicalGraph, type Point } from "@/lib/pathfinding";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatMs, medianTimeSteps } from "./measure";
import { pickMap } from "./mapPicker";
import { buildDurations, phaseProgress, totalDuration, type PhaseDurations } from "./timeline";
import { useInView } from "@/hooks/useInView";

type Algorithm = "astar" | "hpa";
type DragMode = "wall" | "erase" | "start" | "goal" | null;

interface RunStats {
  expanded: number;
  cost: number | null;
  /** Median search time; null until measured. */
  ms: number | null;
  clusterPathLength?: number;
}

interface Visual {
  explored: Point[];
  path: Point[];
  clusterPath: number[];
  /** How long each animation phase lasts for this run (see timeline.ts). */
  durations: PhaseDurations;
}

const NO_DURATIONS: PhaseDurations = { clusters: 0, abstract: 0, explored: 0, path: 0 };

interface GridSize {
  w: number;
  h: number;
}

export interface PathfindingLabProps {
  /** Cluster edge length for hierarchical A* (the original Unity project uses 10). */
  clusterSize?: number;
  /** Grid size on wide screens and on phones (< 640px), chosen once at mount. */
  size?: { wide: GridSize; narrow: GridSize };
  /** Hide the inline usage hint when the surrounding frame already explains it. */
  compact?: boolean;
}

const DEFAULT_SIZE = { wide: { w: 40, h: 24 }, narrow: { w: 24, h: 16 } };
const MEASURE_DEBOUNCE_MS = 250;
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

function readToken(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/**
 * Interactive A* / hierarchical A* playground. Search logic lives in
 * src/lib/pathfinding (shared with the loader); this component only owns
 * editing, animation and drawing. Every statistic shown is measured live.
 */
export function PathfindingLab({ clusterSize: CLUSTER = 8, size: sizes = DEFAULT_SIZE, compact = false }: PathfindingLabProps = {}) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size] = useState(() => (typeof window !== "undefined" && window.innerWidth < 640 ? sizes.narrow : sizes.wide));
  const [seed, setSeed] = useState(17);
  // Maps alternate between layouts built to favour flat A* (open fields) and hierarchical A* (barriers).
  const initial = useMemo(
    () => pickMap({ width: size.w, height: size.h, clusterSize: CLUSTER, seed, favour: seed % 2 === 1 ? "hpa" : "astar" }),
    [seed, size, CLUSTER],
  );
  const [edited, setEdited] = useState(false);
  const [grid, setGrid] = useState<Grid>(initial.grid);
  const [start, setStart] = useState<Point>(initial.start);
  const [goal, setGoal] = useState<Point>(initial.goal);
  const [algorithm, setAlgorithm] = useState<Algorithm>("astar");
  const [showClusters, setShowClusters] = useState(true);
  const [speed, setSpeed] = useState(60); // expansions per second ×10
  const [visual, setVisual] = useState<Visual>({ explored: [], path: [], clusterPath: [], durations: NO_DURATIONS });
  const [progress, setProgress] = useState(1); // 0..1 of the whole animation timeline
  const [stats, setStats] = useState<Record<Algorithm, RunStats | null>>({ astar: null, hpa: null });
  const [announcement, setAnnouncement] = useState("");
  // Keyboard editing: a cell cursor, shown while the grid has focus.
  const [cursor, setCursor] = useState<Point | null>(null);
  const [focused, setFocused] = useState(false);
  const [cursorNote, setCursorNote] = useState("");
  const drag = useRef<DragMode>(null);
  const animation = useRef(0);
  const drawRef = useRef<() => void>(() => {});
  const palette = useRef<{ line: string; signal: string; amber: string; fg: string } | null>(null);

  // Reset the editable map whenever a new seed is generated.
  useEffect(() => {
    // Edits always replace the grid with a copy, so the picked map can be used as-is.
    setGrid(initial.grid);
    setHierarchy(initial.hierarchy);
    setStart(initial.start);
    setGoal(initial.goal);
    setEdited(false);
  }, [initial]);

  // Building the cluster graph costs a few milliseconds, so during a wall drag it is rebuilt once,
  // when the pointer is released, not for every cell painted. Until then only flat A* updates.
  const [hierarchy, setHierarchy] = useState<HierarchicalGraph>(initial.hierarchy);
  const hierarchyFresh = hierarchy.grid === grid && hierarchy.clusterSize === CLUSTER;
  useEffect(() => {
    if (drag.current === null && !hierarchyFresh) setHierarchy(buildHierarchy(grid, CLUSTER));
  }, [grid, CLUSTER, hierarchyFresh]);

  /** Solves with both algorithms (for the comparison table) and animates the selected one. Timing is measured separately. */
  const run = useCallback(
    (animate: boolean) => {
      cancelAnimationFrame(animation.current);
      const flat = findGridPath(grid, start, goal);
      // Mid-drag the cluster graph still describes the old walls: keep the last hierarchical result.
      const hpa = hierarchyFresh ? findHierarchicalPath(hierarchy, start, goal) : null;

      setStats((previous) => ({
        astar: { expanded: flat.expanded, cost: flat.path ? flat.cost : null, ms: previous.astar?.ms ?? null },
        hpa: hpa
          ? {
              expanded: hpa.totalExpanded,
              cost: hpa.path ? hpa.cost : null,
              ms: previous.hpa?.ms ?? null,
              clusterPathLength: hpa.clusterPath.length,
            }
          : previous.hpa,
      }));
      if (algorithm === "hpa" && !hpa) return;

      // HPA* exposes counts but not a per-node order, so for it we animate the path only.
      const explored = algorithm === "astar" ? flat.explored : [];
      const path = (algorithm === "astar" ? flat.path : hpa?.path) ?? [];
      const clusterPath = algorithm === "hpa" && hpa ? hpa.clusterPath : [];
      const durations = buildDurations({
        algorithm,
        showClusters,
        clusters: hierarchy.clusters.length,
        clusterPath: clusterPath.length,
        explored: explored.length,
        path: path.length,
        perSecond: speed * 10,
      });
      setVisual({ explored, path, clusterPath, durations });
      setAnnouncement(
        path.length
          ? `${algorithm === "astar" ? "A*" : "Hierarchical A*"} found a path of ${path.length - 1} steps, expanding ${algorithm === "astar" || !hpa ? flat.expanded : hpa.totalExpanded} nodes.`
          : "No path: the goal is unreachable.",
      );

      if (!animate || reduced) {
        setProgress(1);
        return;
      }
      const total = Math.max(1, totalDuration(durations));
      const startedAt = performance.now();
      setProgress(0);
      const step = (now: number) => {
        const done = Math.min(1, (now - startedAt) / total);
        setProgress(done);
        if (done < 1) animation.current = requestAnimationFrame(step);
      };
      animation.current = requestAnimationFrame(step);
    },
    [algorithm, goal, grid, hierarchy, hierarchyFresh, reduced, showClusters, speed, start],
  );

  // A new map or a different algorithm plays the whole animation (clusters are built first for
  // hierarchical A*); editing walls or dragging start/goal re-solves instantly.
  const { ref: viewRef, inView } = useInView<HTMLDivElement>({ once: true, rootMargin: "0px" });
  const animateNext = useRef(true);
  useEffect(() => {
    if (!inView) {
      run(false);
      return;
    }
    run(animateNext.current);
    animateNext.current = false;
  }, [grid, start, goal, algorithm, inView, hierarchy]); // eslint-disable-line react-hooks/exhaustive-deps

  // Timing repeats each search many times, so it starts once the map has stopped changing, and
  // runs one ~3 ms batch per task so the page stays responsive while it measures.
  useEffect(() => {
    if (!hierarchyFresh) return;
    let timer = 0;
    const flatSteps = medianTimeSteps(() => findGridPath(grid, start, goal));
    const hpaSteps = medianTimeSteps(() => findHierarchicalPath(hierarchy, start, goal));
    let flatMs: number | null = null;
    const step = () => {
      if (flatMs === null) {
        const next = flatSteps.next();
        if (next.done) flatMs = next.value;
      } else {
        const next = hpaSteps.next();
        if (next.done) {
          const measuredFlat = flatMs;
          setStats((previous) => ({
            astar: previous.astar && { ...previous.astar, ms: measuredFlat },
            hpa: previous.hpa && { ...previous.hpa, ms: next.value },
          }));
          return;
        }
      }
      timer = window.setTimeout(step, 0);
    };
    timer = window.setTimeout(step, MEASURE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [grid, start, goal, hierarchy, hierarchyFresh]);

  useEffect(() => () => cancelAnimationFrame(animation.current), []);

  // ---- drawing -------------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = wrap.clientWidth;
      const cell = width / grid.width;
      const height = cell * grid.height;
      // Only touch the backing store when the size changes (assigning it clears and reallocates).
      const backingWidth = Math.round(width * dpr);
      const backingHeight = Math.round(height * dpr);
      if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
        canvas.width = backingWidth;
        canvas.height = backingHeight;
        canvas.style.height = `${height}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Read colour tokens at the start/end of an animation, not on every frame.
      if (palette.current === null || progress === 0 || progress >= 1) {
        palette.current = {
          line: readToken("--line", "233 235 230"),
          signal: readToken("--signal", "93 242 162"),
          amber: readToken("--path", "242 184 75"),
          fg: readToken("--fg", "232 234 228"),
        };
      }
      const { line, signal, amber, fg } = palette.current;
      const gap = Math.max(1, cell * 0.08);
      const rect = (x: number, y: number) => [x * cell + gap / 2, y * cell + gap / 2, cell - gap, cell - gap] as const;

      // Open floor: faint tiles. Walls: solid, full-cell blocks so neighbouring walls merge into
      // obvious obstacles, in a neutral tone that never competes with the green search or amber path.
      ctx.fillStyle = `rgb(${line} / 0.05)`;
      for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) if (grid.isWalkable(x, y)) ctx.fillRect(...rect(x, y));
      }
      ctx.fillStyle = `rgb(${fg} / 0.58)`;
      for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) {
          if (!grid.isWalkable(x, y)) ctx.fillRect(x * cell - 0.25, y * cell - 0.25, cell + 0.5, cell + 0.5);
        }
      }

      const phase = phaseProgress(visual.durations, progress * totalDuration(visual.durations));
      const animating = progress < 1;
      const clusterRect = (id: number) => {
        const c = hierarchy.clusters[id];
        return [c.x0 * cell, c.y0 * cell, (c.x1 - c.x0 + 1) * cell, (c.y1 - c.y0 + 1) * cell] as const;
      };

      if (algorithm === "hpa" && showClusters) {
        // 1. Precomputation: clusters are built one by one, each with its border entrances.
        const clusterCount = hierarchy.clusters.length;
        const built = phase.clusters >= 1 ? clusterCount : Math.floor(phase.clusters * clusterCount);
        if (built < clusterCount && animating) {
          ctx.fillStyle = `rgb(${signal} / 0.12)`; // the cluster being built right now
          ctx.fillRect(...clusterRect(built));
        }
        // 2. Abstract search: the clusters on the high-level route light up in order.
        const routeShown = phase.abstract >= 1 ? visual.clusterPath.length : Math.ceil(phase.abstract * visual.clusterPath.length);
        for (let i = 0; i < routeShown; i++) {
          ctx.fillStyle = `rgb(${amber} / ${animating && i === routeShown - 1 && phase.abstract < 1 ? 0.18 : 0.07})`;
          ctx.fillRect(...clusterRect(visual.clusterPath[i]));
        }
        ctx.strokeStyle = `rgb(${line} / 0.28)`;
        ctx.lineWidth = 1;
        for (let id = 0; id < built; id++) ctx.strokeRect(...clusterRect(id));
        ctx.fillStyle = `rgb(${signal} / 0.75)`;
        const r = Math.max(1.5, cell * 0.14);
        for (const e of hierarchy.entrances) {
          if (e.cluster >= built) continue;
          ctx.fillRect(e.point.x * cell + cell / 2 - r, e.point.y * cell + cell / 2 - r, r * 2, r * 2);
        }
      }

      // 3. Flat A*: explored cells in expansion order.
      const exploredShown = Math.floor(phase.explored * visual.explored.length);
      for (let i = 0; i < exploredShown; i++) {
        const p = visual.explored[i];
        const fresh = exploredShown - i < 12 && animating;
        ctx.fillStyle = `rgb(${signal} / ${fresh ? 0.45 : 0.16})`;
        ctx.fillRect(...rect(p.x, p.y));
      }
      // 4. The path, traced from start to goal.
      const pathShown = Math.floor(phase.path * visual.path.length);
      if (pathShown > 1) {
        const count = pathShown;
        ctx.fillStyle = `rgb(${amber} / 0.85)`;
        for (let i = 0; i < count; i++) ctx.fillRect(...rect(visual.path[i].x, visual.path[i].y));
        ctx.strokeStyle = `rgb(${amber})`;
        ctx.lineWidth = Math.max(1, cell * 0.08);
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const p = visual.path[i];
          const cx = p.x * cell + cell / 2;
          const cy = p.y * cell + cell / 2;
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }

      // Start and goal: markers larger than a cell, with a dark ring so they read on any tile.
      const marker = (p: Point, fill: string) => {
        const r = Math.max(4, cell * 0.62);
        // Keep the whole marker on the canvas when it sits on an edge cell.
        const cx = Math.min(Math.max(p.x * cell + cell / 2, r + 1), width - r - 1);
        const cy = Math.min(Math.max(p.y * cell + cell / 2, r + 1), height - r - 1);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, cell * 0.16);
        ctx.strokeStyle = "rgb(10 10 10)";
        ctx.stroke();
      };
      marker(start, `rgb(${fg})`);
      marker(goal, `rgb(${amber})`);

      // Keyboard cursor.
      if (focused && cursor) {
        ctx.strokeStyle = `rgb(${signal})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(cursor.x * cell + 1, cursor.y * cell + 1, cell - 2, cell - 2);
      }
    };
    drawRef.current = draw;
    draw();
  }, [CLUSTER, algorithm, cursor, focused, goal, grid, hierarchy, progress, showClusters, start, visual]);

  // One ResizeObserver for the component's lifetime; it redraws with the latest state.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(() => drawRef.current());
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  // ---- editing ---------------------------------------------------------------------
  const cellFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>): Point | null => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * grid.width);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * grid.height);
    return grid.inBounds(x, y) ? { x, y } : null;
  };

  const applyDrag = (p: Point) => {
    const mode = drag.current;
    if (mode) setEdited(true);
    if (mode === "start" && grid.isWalkable(p.x, p.y) && !same(p, goal)) setStart(p);
    else if (mode === "goal" && grid.isWalkable(p.x, p.y) && !same(p, start)) setGoal(p);
    else if ((mode === "wall" || mode === "erase") && !same(p, start) && !same(p, goal)) {
      const wantWall = mode === "wall";
      if (grid.isWalkable(p.x, p.y) === wantWall) {
        setGrid((g) => {
          const next = g.clone();
          next.setWall(p.x, p.y, wantWall);
          return next;
        });
      }
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = cellFromEvent(event);
    if (!p) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = same(p, start) ? "start" : same(p, goal) ? "goal" : grid.isWalkable(p.x, p.y) ? "wall" : "erase";
    applyDrag(p);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const p = cellFromEvent(event);
    if (p) applyDrag(p);
  };
  const onPointerUp = () => {
    drag.current = null;
    if (!hierarchyFresh) setHierarchy(buildHierarchy(grid, CLUSTER));
  };

  // ---- keyboard editing: a cell cursor, shown while the grid has focus -----------------------
  const describeCell = (p: Point) => {
    const what = same(p, start) ? "start" : same(p, goal) ? "goal" : grid.isWalkable(p.x, p.y) ? "open" : "wall";
    return `Column ${p.x + 1}, row ${p.y + 1}: ${what}.`;
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
    const at = cursor ?? start;
    const stepSize = event.shiftKey ? 5 : 1;
    const moves: Record<string, Point> = {
      ArrowUp: { x: at.x, y: at.y - stepSize },
      ArrowDown: { x: at.x, y: at.y + stepSize },
      ArrowLeft: { x: at.x - stepSize, y: at.y },
      ArrowRight: { x: at.x + stepSize, y: at.y },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      const next = { x: Math.min(grid.width - 1, Math.max(0, move.x)), y: Math.min(grid.height - 1, Math.max(0, move.y)) };
      setCursor(next);
      setCursorNote(describeCell(next));
      return;
    }
    const key = event.key.toLowerCase();
    if (key === " " || key === "enter") {
      event.preventDefault();
      if (same(at, start) || same(at, goal)) {
        setCursorNote("The start and goal can't be walls. Press S or G elsewhere to move them.");
        return;
      }
      const wall = grid.isWalkable(at.x, at.y);
      setEdited(true);
      setGrid((g) => {
        const next = g.clone();
        next.setWall(at.x, at.y, wall);
        return next;
      });
      setCursorNote(`${wall ? "Wall placed" : "Wall removed"} at column ${at.x + 1}, row ${at.y + 1}.`);
    } else if ((key === "s" || key === "g") && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const other = key === "s" ? goal : start;
      if (!grid.isWalkable(at.x, at.y) || same(at, other)) {
        setCursorNote(`Can't put the ${key === "s" ? "start" : "goal"} on a ${same(at, other) ? "the other marker" : "wall"}.`);
        return;
      }
      setEdited(true);
      if (key === "s") setStart(at);
      else setGoal(at);
      setCursorNote(`${key === "s" ? "Start" : "Goal"} moved to column ${at.x + 1}, row ${at.y + 1}.`);
    }
  };

  const clearWalls = () => {
    setEdited(true);
    setGrid(new Grid(grid.width, grid.height));
  };

  const name = (a: "astar" | "hpa") => (a === "astar" ? "flat A*" : "hierarchical A*");
  const faster: "astar" | "hpa" | null =
    stats.astar?.ms != null && stats.hpa?.ms != null && stats.astar.cost != null && stats.hpa.cost != null
      ? stats.astar.ms <= stats.hpa.ms
        ? "astar"
        : "hpa"
      : null;

  const active = stats[algorithm];
  return (
    <div ref={viewRef}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4 hairline">
        <div role="radiogroup" aria-label="Algorithm" className="flex gap-1">
          {(["astar", "hpa"] as const).map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={algorithm === a}
              onClick={() => {
                animateNext.current = true;
                setAlgorithm(a);
              }}
              className={`btn h-8 px-3 text-[0.72rem] ${algorithm === a ? "border-fg bg-fg text-ink" : "text-muted"}`}
            >
              {a === "astar" ? "A*" : "Hierarchical A*"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary h-8 px-3 text-[0.72rem]" onClick={() => run(true)}>
            ▶ Animate search
          </button>
          <button
            type="button"
            className="btn h-8 px-3 text-[0.72rem]"
            onClick={() => {
              animateNext.current = true;
              setSeed((s) => s + 1);
            }}
          >
            New map
          </button>
          <button type="button" className="btn h-8 px-3 text-[0.72rem]" onClick={clearWalls}>
            Clear walls
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[0.72rem] text-muted">
        <label className="flex items-center gap-2">
          Speed
          <input
            type="range"
            min={10}
            max={200}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-28 accent-[rgb(var(--signal))]"
            aria-label="Animation speed"
          />
        </label>
        {algorithm === "hpa" && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showClusters}
              onChange={(e) => setShowClusters(e.target.checked)}
              className="accent-[rgb(var(--signal))]"
            />
            Show clusters ({CLUSTER}×{CLUSTER}) & entrances
          </label>
        )}
        {!compact && (
          <span className="text-faint">
            Drag on the grid to draw or erase walls · drag the start or goal to move them · or focus the grid and use the arrow keys, Space,
            S and G
          </span>
        )}
      </div>

      <ul aria-label="Legend" className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[0.7rem] text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 bg-fg/60" />
          Wall
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 border hairline bg-line/5" />
          Open
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 bg-signal/30" />
          Explored by A*
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 bg-path" />
          Path
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 rounded-full bg-fg" />
          Start
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 rounded-full bg-path" />
          Goal
        </li>
        {algorithm === "hpa" && showClusters && (
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 bg-signal/70" />
            Cluster entrance
          </li>
        )}
      </ul>

      <div ref={wrapRef} className="mt-3 w-full touch-none select-none">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-signal"
          tabIndex={0}
          role="application"
          aria-roledescription="grid editor"
          aria-label={`Pathfinding grid, ${grid.width} by ${grid.height} cells. Arrow keys move the cursor (Shift for 5 cells), Space toggles a wall, S places the start, G places the goal.`}
          onFocus={() => {
            setFocused(true);
            const at = cursor ?? start;
            setCursor(at);
            setCursorNote(describeCell(at));
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <p className="sr-only" aria-live="assertive" data-testid="grid-cursor">
        {cursorNote}
      </p>

      <div className="mt-6 grid gap-px border hairline bg-line/10 sm:grid-cols-2">
        {(["astar", "hpa"] as const).map((a) => {
          const s = stats[a];
          return (
            <div key={a} className={`bg-ink p-5 ${algorithm === a ? "" : "opacity-70"}`}>
              <p className="label mb-3">{a === "astar" ? "A* (flat)" : `Hierarchical A* · ${CLUSTER}×${CLUSTER} clusters`}</p>
              {s ? (
                <dl className="grid grid-cols-3 gap-3 font-mono text-sm">
                  <div>
                    <dt className="text-[0.68rem] text-faint">expanded</dt>
                    <dd className="text-fg">{s.expanded}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.68rem] text-faint">path cost</dt>
                    <dd className="text-fg">{s.cost ?? "no path"}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.68rem] text-faint">median time</dt>
                    <dd className="text-fg">{s.ms === null ? "measuring…" : formatMs(s.ms)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-muted">—</p>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-3 font-mono text-[0.75rem] text-muted" aria-live="polite" data-testid="map-verdict">
        {edited ? "Your edited map" : `This map was generated to favour ${name(initial.favour)}`}
        {faster && (
          <>
            {" · "}measured faster here: <span className="text-fg">{name(faster)}</span>
          </>
        )}
        {!edited && " · New map alternates between the two."}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-faint">
        Open fields suit flat A*: it heads almost straight for the goal, while hierarchical A* still pays to join the start and goal to the
        cluster graph and refine every hop. Walls with gaps at alternating ends suit hierarchical A*: the heuristic keeps pulling flat A*
        into the dead end behind each wall, while the cluster plan already knows the way round.
      </p>
      <p className="mt-3 text-xs leading-relaxed text-faint">
        Times are measured in your browser just now with <code>performance.now()</code>. Browsers round that clock (Chrome to 100 µs), so
        each search is repeated in batches long enough to time accurately and the per-run median is shown. Hierarchical figures exclude the
        one-off cluster precomputation ({hierarchy.buildExpanded} node expansions), which a game amortises across every query.
        {active && stats.astar?.cost != null && stats.hpa?.cost != null && stats.hpa.cost > stats.astar.cost && (
          <>
            {" "}
            On this map the hierarchical path is {stats.hpa.cost - stats.astar.cost} steps longer than optimal, the known HPA* trade-off.
          </>
        )}
      </p>
    </div>
  );
}
