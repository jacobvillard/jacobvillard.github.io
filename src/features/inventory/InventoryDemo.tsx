import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactElement } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { itemIcons } from "./ItemIcon";
import { InventoryGrid, footprint, type ItemDef, type PlacedItem } from "./inventoryGrid";
import { getInventoryItem } from "./items";

const gridWidth = 10;
const gridHeight = 6;
const initialIds = ["sword", "rifle", "health", "buff", "apple", "rations", "shield", "bread"];

interface DragState {
  uid?: string;
  def: ItemDef;
  x: number;
  y: number;
  rotated: boolean;
}

/** True for an item already on the grid (a drag from the stash has no uid yet). */
function isPlaced(item: PlacedItem | DragState): item is PlacedItem {
  return "uid" in item && item.uid !== undefined && "x" in item;
}

/** Movement (px) before a press becomes a drag, so a plain click never moves an item. */
const DRAG_THRESHOLD_PX = 4;

interface Gesture {
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  /** Grabbed cell relative to the item origin (null for stash items, which centre on the cursor). */
  grab: { dx: number; dy: number } | null;
}

function makeInitialGrid(): InventoryGrid {
  const grid = new InventoryGrid(gridWidth, gridHeight);
  const initialPositions = [
    ["sword", 0, 0, false],
    ["health", 2, 0, false],
    ["buff", 3, 0, false],
    ["rations", 5, 0, false],
    ["apple", 8, 0, false],
  ] as const;

  for (const [id, x, y, rotated] of initialPositions) {
    const def = getInventoryItem(id);
    grid.place({ uid: id, def, x, y, rotated });
  }

  return grid;
}

function describeCheck(grid: InventoryGrid, drag: DragState): string {
  const check = grid.canPlace(drag.def, drag.x, drag.y, drag.rotated, drag.uid);

  if (check.ok) {
    return "Ready to place";
  }

  if (check.reason === "out-of-bounds") {
    return "Can't place: outside the grid";
  }

  const occupied = check.cells.find((cell) => grid.itemAt(cell.x, cell.y)?.uid !== drag.uid);
  const name = occupied === undefined ? "another item" : (grid.itemAt(occupied.x, occupied.y)?.def.name ?? "another item");
  return `Can't place: overlaps ${name}`;
}

/** Interactive browser adaptation of the Unity inventory placement rules. */
export default function InventoryDemo(): ReactElement {
  const reducedMotion = useReducedMotion();
  const [grid, setGrid] = useState<InventoryGrid>(() => makeInitialGrid());
  const [drag, setDrag] = useState<DragState | null>(null);
  const [showData, setShowData] = useState(false);
  const [announcement, setAnnouncement] = useState("Inventory ready");
  const boardRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const itemButtons = useRef(new Map<string, HTMLButtonElement>());
  const [focusUid, setFocusUid] = useState<string | null>(null);

  // After a drop, keep focus on the placed item (a stash button unmounts when its item is placed).
  useEffect(() => {
    if (focusUid !== null) {
      itemButtons.current.get(focusUid)?.focus();
      setFocusUid(null);
    }
  }, [focusUid]);

  const placed = [...grid.items.values()];
  const stash = initialIds.filter((id) => !grid.items.has(id)).map(getInventoryItem);
  const usedCells = grid.slots.filter((slot) => slot !== null).length;
  const dragCheck = drag === null ? undefined : grid.canPlace(drag.def, drag.x, drag.y, drag.rotated, drag.uid);

  const gridCells = useMemo(() => {
    return Array.from({ length: gridWidth * gridHeight }, (_, index) => ({
      x: index % gridWidth,
      y: Math.floor(index / gridWidth),
    }));
  }, []);

  const startDrag = (def: ItemDef, item?: PlacedItem): void => {
    const next =
      item === undefined
        ? { def, x: 0, y: 0, rotated: false }
        : { uid: item.uid, def: item.def, x: item.x, y: item.y, rotated: item.rotated };
    setDrag(next);
    setAnnouncement(`${def.name} picked up`);
  };

  const pointToCell = (clientX: number, clientY: number, current: DragState): DragState => {
    const rect = boardRef.current?.getBoundingClientRect();

    if (rect === undefined) {
      return current;
    }

    const size = footprint(current);
    // Keep the cell that was grabbed under the cursor (centre the footprint for stash items),
    // then clamp inside the grid so drops near an edge still land.
    const cellX = ((clientX - rect.left) / rect.width) * gridWidth;
    const cellY = ((clientY - rect.top) / rect.height) * gridHeight;
    const grab = gesture.current?.grab;
    const rawX = grab ? Math.floor(cellX) - grab.dx : Math.floor(cellX - size.w / 2);
    const rawY = grab ? Math.floor(cellY) - grab.dy : Math.floor(cellY - size.h / 2);
    const x = Math.min(Math.max(rawX, 0), gridWidth - size.w);
    const y = Math.min(Math.max(rawY, 0), gridHeight - size.h);
    return { ...current, x, y };
  };

  const drop = (current: DragState): void => {
    const check = grid.canPlace(current.def, current.x, current.y, current.rotated, current.uid);

    if (!check.ok) {
      setAnnouncement(describeCheck(grid, current));
      setDrag(null);
      return;
    }

    const next = new InventoryGrid(gridWidth, gridHeight);

    for (const item of grid.items.values()) {
      next.place(item);
    }

    const uid = current.uid ?? current.def.id;
    const didPlace =
      current.uid === undefined
        ? next.place({ uid, def: current.def, x: current.x, y: current.y, rotated: current.rotated })
        : next.move(uid, current.x, current.y, current.rotated);

    if (didPlace) {
      setGrid(next);
      setFocusUid(uid);
      setAnnouncement(`${current.def.name} placed at column ${current.x + 1}, row ${current.y + 1}`);
    }

    setDrag(null);
  };

  const rotate = (): void => {
    if (drag === null) {
      setAnnouncement("Pick up an item before rotating it");
      return;
    }

    setDrag({ ...drag, rotated: !drag.rotated });
    setAnnouncement(`${drag.def.name} rotated`);
  };

  const moveGhost = (xDelta: number, yDelta: number): void => {
    if (drag === null) {
      return;
    }

    setDrag({ ...drag, x: drag.x + xDelta, y: drag.y + yDelta });
  };

  const onItemKeyDown = (event: KeyboardEvent<HTMLButtonElement>, def: ItemDef, item?: PlacedItem): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (drag === null) {
        startDrag(def, item);
      } else {
        drop(drag);
      }

      return;
    }

    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      rotate();
      return;
    }

    const offsets: Record<string, readonly [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const offset = offsets[event.key];

    if (offset !== undefined) {
      event.preventDefault();
      moveGhost(offset[0], offset[1]);
    }

    if (event.key === "Escape" && drag !== null) {
      event.preventDefault();
      setDrag(null);
      setAnnouncement("Placement cancelled");
    }
  };

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      // Skip keys an item button already handled, or the item would rotate twice.
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]") !== null;
      if (event.ctrlKey || event.metaKey || event.altKey || typing) {
        return;
      }
      if (event.key.toLowerCase() === "r" && drag !== null && !event.defaultPrevented) {
        event.preventDefault();
        rotate();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drag]); // eslint-disable-line react-hooks/exhaustive-deps -- rotate only reads drag

  const itemStyle = (item: PlacedItem | DragState): CSSProperties => {
    const size = footprint(item);
    return {
      left: `${(item.x / gridWidth) * 100}%`,
      top: `${(item.y / gridHeight) * 100}%`,
      width: `${(size.w / gridWidth) * 100}%`,
      height: `${(size.h / gridHeight) * 100}%`,
      transition: reducedMotion ? "none" : "transform 220ms cubic-bezier(.16,1,.3,1), opacity 180ms cubic-bezier(.16,1,.3,1)",
    };
  };

  /**
   * Pointer drag shared by grid items and stash items. A press without movement is not a
   * drag (so a click never moves an item); pointercancel (e.g. the browser taking over for
   * a scroll on touch) cleanly abandons the drag.
   */
  const dragHandlers = (def: ItemDef, item?: PlacedItem) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      const rect = boardRef.current?.getBoundingClientRect();
      let grab: Gesture["grab"] = null;
      if (item && rect) {
        const cellX = Math.floor(((event.clientX - rect.left) / rect.width) * gridWidth);
        const cellY = Math.floor(((event.clientY - rect.top) / rect.height) * gridHeight);
        grab = { dx: cellX - item.x, dy: cellY - item.y };
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false, grab };
      startDrag(def, item);
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const active = gesture.current;
      if (active === null || active.pointerId !== event.pointerId) {
        return;
      }
      if (!active.moved && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < DRAG_THRESHOLD_PX) {
        return;
      }
      active.moved = true;
      setDrag((current) => (current === null ? null : pointToCell(event.clientX, event.clientY, current)));
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const active = gesture.current;
      if (active === null || active.pointerId !== event.pointerId) {
        return;
      }
      if (active.moved && drag !== null) {
        drop(pointToCell(event.clientX, event.clientY, drag));
      } else {
        setDrag(null);
      }
      gesture.current = null;
    },
    onPointerCancel: () => {
      gesture.current = null;
      setDrag(null);
    },
  });

  const renderItem = (item: PlacedItem | DragState, ghost = false): ReactElement => {
    const Icon = itemIcons[item.def.id];
    const isDraggedItem = drag?.uid === ("uid" in item ? item.uid : undefined);
    const invalid = ghost && dragCheck !== undefined && !dragCheck.ok;
    const className = ghost
      ? `absolute z-20 border p-1 text-left ${invalid ? "border-danger bg-raised text-danger" : "border-signal bg-raised text-signal"}`
      : "absolute z-10 touch-none border border-path/50 bg-raised text-fg p-1 text-left hover:border-path focus-visible:outline-none focus-visible:border-path";

    return (
      <button
        key={"uid" in item ? item.uid : "ghost"}
        type="button"
        className={className}
        style={{ ...itemStyle(item), opacity: isDraggedItem && !ghost ? 0.25 : 1 }}
        aria-label={`${item.def.name}, ${footprint(item).w} by ${footprint(item).h} cells`}
        onKeyDown={(event) => onItemKeyDown(event, item.def, isPlaced(item) ? item : undefined)}
        tabIndex={ghost ? -1 : undefined}
        aria-hidden={ghost || undefined}
        ref={(element) => {
          if (!ghost && isPlaced(item)) {
            if (element) itemButtons.current.set(item.uid, element);
            else itemButtons.current.delete(item.uid);
          }
        }}
        {...(ghost ? {} : dragHandlers(item.def, isPlaced(item) ? item : undefined))}
      >
        <Icon className="h-4 w-4" />
        <span className="block truncate text-[10px] leading-3">{item.def.name}</span>
      </button>
    );
  };

  return (
    <section className="bg-surface border border-line/20 p-4 font-mono" aria-label="Inventory logic browser demo">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn" onClick={rotate}>
          Rotate <span aria-hidden="true">R</span>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            // Repack everything, stash included: largest footprint first, first fit in row-major order.
            const next = new InventoryGrid(gridWidth, gridHeight);
            const everything = [...placed.map((item) => ({ uid: item.uid, def: item.def })), ...stash.map((def) => ({ uid: def.id, def }))];
            everything.sort((a, b) => b.def.width * b.def.height - a.def.width * a.def.height);
            let failed = 0;
            for (const { uid, def } of everything) {
              const fit = next.findFirstFit(def);
              if (fit === undefined || !next.place({ uid, def, ...fit })) {
                failed++;
              }
            }
            setGrid(next);
            setAnnouncement(failed === 0 ? "Inventory auto-sorted" : `${failed} items did not fit`);
          }}
        >
          Auto-sort
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setGrid(makeInitialGrid());
            setDrag(null);
            setAnnouncement("Inventory reset");
          }}
        >
          Reset
        </button>
        <label className="chip cursor-pointer">
          <input type="checkbox" checked={showData} onChange={(event) => setShowData(event.target.checked)} /> Show grid data
        </label>
      </div>

      <p className="mb-3 text-xs text-muted">
        placed {placed.length}/8 · {usedCells}/60 cells used
      </p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_10rem]">
        <div
          ref={boardRef}
          className="relative w-full select-none border border-line/20"
          style={{ aspectRatio: "10 / 6" }}
          onContextMenu={(event) => {
            if (drag !== null) {
              event.preventDefault();
              rotate();
            }
          }}
        >
          <div className="grid h-full w-full grid-cols-10 grid-rows-6">
            {gridCells.map((cell) => (
              <div key={`${cell.x}-${cell.y}`} className="aspect-square border border-line/10" />
            ))}
          </div>
          {placed.map((item) => renderItem(item))}
          {drag !== null && renderItem(drag, true)}
        </div>

        <aside className="border border-line/20 p-2" aria-label="Item stash">
          <p className="label mb-2 text-faint">stash</p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
            {stash.map((def) => {
              const Icon = itemIcons[def.id];
              return (
                <button
                  key={def.id}
                  type="button"
                  className="touch-none border border-line/20 p-2 text-left text-xs text-fg hover:border-path focus-visible:outline-none focus-visible:border-path"
                  {...dragHandlers(def)}
                  onKeyDown={(event) => onItemKeyDown(event, def)}
                >
                  <Icon className="mb-1 h-4 w-4 text-path" />
                  <span className="block">{def.name}</span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {showData && (
        <div className="mt-4 overflow-x-auto border border-line/20 p-2 text-[10px] text-muted" aria-label="Underlying grid slot array">
          <div className="grid min-w-[30rem] grid-cols-10 gap-px">
            {grid.slots.map((uid, index) => (
              <span key={index} className="bg-raised p-1 text-center">
                {uid === null ? "." : uid.slice(0, 3)}
              </span>
            ))}
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <p className="mt-4 text-xs text-faint">
        Browser adaptation of the Unity system's placement rules — written in TypeScript for this site.
      </p>
    </section>
  );
}
