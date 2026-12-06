import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactElement } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { CHEST_GRID, PLAYER_GRID, fillChest } from "./chest";
import { itemIcons } from "./ItemIcon";
import { InventoryGrid, footprint, type PlacedItem } from "./inventoryGrid";
import { getInventoryItem, healthChange, type InventoryItem } from "./items";

type GridKey = "player" | "chest";
type Grids = Record<GridKey, InventoryGrid>;

const SIZES: Record<GridKey, { columns: number; rows: number }> = { player: PLAYER_GRID, chest: CHEST_GRID };
const LABELS: Record<GridKey, string> = { player: "Inventory", chest: "Chest" };
const MAX_HEALTH = 100;
const EFFECT_MS = 10_000; // every potion effect in Controller.cs lasts 10 seconds
const DRAG_THRESHOLD_PX = 4;
const FLASH_MS = 220;

/** The item currently held on the cursor (removed from its grid, as in InventoryController.ClickItem). */
interface Held {
  item: PlacedItem;
  from: GridKey;
  rotated: boolean;
  /** Where it would land: grid and top-left cell. */
  at: { grid: GridKey; x: number; y: number };
  /** Grabbed cell relative to the item's top-left, so a drag keeps the item under the cursor. */
  grab: { dx: number; dy: number };
}

interface Gesture {
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface Effect {
  name: string;
  until: number;
}

function cloneGrid(grid: InventoryGrid): InventoryGrid {
  const next = new InventoryGrid(grid.width, grid.height);
  for (const item of grid.items.values()) {
    next.place(item);
  }
  return next;
}

const itemData = (item: PlacedItem): InventoryItem => getInventoryItem(item.def.id);
const isSquare = (item: PlacedItem) => item.def.width === item.def.height;

/**
 * Browser version of InventorySystemV2: the player's inventory and a looted
 * chest, both drawn the way the original draws them. Placement rules live in
 * inventoryGrid.ts; this component only owns input, feedback and drawing.
 */
export default function InventoryDemo(): ReactElement {
  const reducedMotion = useReducedMotion();
  const [chestSeed, setChestSeed] = useState(1);
  const [grids, setGrids] = useState<Grids>(() => ({
    player: new InventoryGrid(PLAYER_GRID.columns, PLAYER_GRID.rows),
    chest: fillChest(1),
  }));
  const [held, setHeld] = useState<Held | null>(null);
  const [flash, setFlash] = useState(false);
  const [health, setHealth] = useState(MAX_HEALTH);
  const [effects, setEffects] = useState<Effect[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [showData, setShowData] = useState(false);
  const [announcement, setAnnouncement] = useState("Chest opened. Move items into your inventory.");
  const [focusUid, setFocusUid] = useState<string | null>(null);
  /** The original shows a tooltip with ItemData.id and desc on hover; here it's a status line. */
  const [hovered, setHovered] = useState<string | null>(null);

  const gridRefs = useRef<Record<GridKey, HTMLDivElement | null>>({ player: null, chest: null });
  const appRef = useRef<HTMLDivElement>(null);
  const itemButtons = useRef(new Map<string, HTMLButtonElement>());
  const gesture = useRef<Gesture | null>(null);
  const flashTimer = useRef(0);

  // Mirror state in refs for the window-level pointer listeners.
  const heldRef = useRef(held);
  heldRef.current = held;
  const gridsRef = useRef(grids);
  gridsRef.current = grids;

  useEffect(() => {
    if (focusUid !== null) {
      itemButtons.current.get(focusUid)?.focus();
      setFocusUid(null);
    }
  }, [focusUid]);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  // Tick potion timers only while an effect is running.
  useEffect(() => {
    if (effects.length === 0) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      setEffects((list) => list.filter((effect) => effect.until > time));
    }, 500);
    return () => window.clearInterval(timer);
  }, [effects.length]);

  const showInvalid = useCallback((message: string) => {
    // GridInv.OutputInvalidPlacement tints the item red for a moment.
    setFlash(true);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(false), FLASH_MS);
    setAnnouncement(message);
  }, []);

  const pickUp = useCallback((item: PlacedItem, from: GridKey, grab = { dx: 0, dy: 0 }) => {
    setGrids((current) => {
      const next = { ...current, [from]: cloneGrid(current[from]) };
      next[from].remove(item.uid);
      return next;
    });
    setHeld({ item, from, rotated: item.rotated, at: { grid: from, x: item.x, y: item.y }, grab });
    setHovered(null);
    setAnnouncement(`${item.def.name} picked up. Arrow keys move it, R rotates, Enter places, Escape puts it back.`);
  }, []);

  /** Tries to drop the held item where it is aimed. Returns false (and flashes) if it doesn't fit. */
  const tryPlace = useCallback(
    (override?: Held): boolean => {
      const current = override ?? heldRef.current;
      if (current === null) return false;
      const target = gridsRef.current[current.at.grid];
      const check = target.canPlace(current.item.def, current.at.x, current.at.y, current.rotated);
      if (!check.ok) {
        showInvalid(
          check.reason === "out-of-bounds" ? "Doesn't fit there: outside the grid." : "Doesn't fit there: another item is in the way.",
        );
        return false;
      }
      const placed = { ...current.item, x: current.at.x, y: current.at.y, rotated: current.rotated };
      setGrids((grids) => {
        const next = { ...grids, [current.at.grid]: cloneGrid(grids[current.at.grid]) };
        next[current.at.grid].place(placed);
        return next;
      });
      setHeld(null);
      setFocusUid(placed.uid);
      setAnnouncement(
        `${placed.def.name} placed in the ${LABELS[current.at.grid].toLowerCase()}, column ${placed.x + 1}, row ${placed.y + 1}.`,
      );
      return true;
    },
    [showInvalid],
  );

  /** Returns the held item to where it was picked up from (always free: nothing else moved). */
  const cancel = useCallback(() => {
    const current = heldRef.current;
    if (current === null) return;
    setGrids((grids) => {
      const next = { ...grids, [current.from]: cloneGrid(grids[current.from]) };
      next[current.from].place(current.item);
      return next;
    });
    setHeld(null);
    setFocusUid(current.item.uid);
    setAnnouncement(`${current.item.def.name} put back.`);
  }, []);

  const rotate = useCallback(() => {
    const current = heldRef.current;
    if (current === null) {
      setAnnouncement("Pick up an item before rotating it.");
      return;
    }
    if (isSquare(current.item)) {
      setAnnouncement(`${current.item.def.name} is square, so it doesn't rotate (InventoryController.Rotate skips squares).`);
      return;
    }
    const rotated = !current.rotated;
    const size = footprint({ def: current.item.def, rotated });
    const bounds = SIZES[current.at.grid];
    setHeld({
      ...current,
      rotated,
      at: { ...current.at, x: Math.min(current.at.x, bounds.columns - size.w), y: Math.min(current.at.y, bounds.rows - size.h) },
    });
    setAnnouncement(`${current.item.def.name} rotated.`);
  }, []);

  /** Right-click: InventoryController.RightClickItem → Controller.Interaction. */
  const consumeItem = useCallback((item: PlacedItem, from: GridKey) => {
    const data = itemData(item);
    setGrids((grids) => {
      const next = { ...grids, [from]: cloneGrid(grids[from]) };
      next[from].remove(item.uid);
      return next;
    });
    const change = healthChange(data);
    setHealth((value) => Math.max(0, Math.min(MAX_HEALTH, value + change)));
    if (data.kind === "potion" && data.id !== "heal") {
      const time = Date.now();
      setNow(time);
      setEffects((list) => [...list.filter((effect) => effect.name !== data.id), { name: data.id, until: time + EFFECT_MS }]);
    }
    const outcome =
      change > 0
        ? `healed ${change}`
        : change < 0
          ? `took ${-change} damage (weapons hurt when eaten)`
          : `${data.id} effect for 10 seconds`;
    setAnnouncement(`Used ${data.name}: ${outcome}.`);
  }, []);

  /** Maps a pointer position to a grid cell for the held item, keeping the grabbed cell under the cursor. */
  const aim = useCallback((clientX: number, clientY: number): Held | null => {
    const current = heldRef.current;
    if (current === null) return null;
    const size = footprint({ def: current.item.def, rotated: current.rotated });
    for (const key of ["player", "chest"] as const) {
      const rect = gridRefs.current[key]?.getBoundingClientRect();
      if (!rect || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) continue;
      const { columns, rows } = SIZES[key];
      const cellX = Math.floor(((clientX - rect.left) / rect.width) * columns);
      const cellY = Math.floor(((clientY - rect.top) / rect.height) * rows);
      const x = Math.max(0, Math.min(cellX - current.grab.dx, columns - size.w));
      const y = Math.max(0, Math.min(cellY - current.grab.dy, rows - size.h));
      if (current.at.grid === key && current.at.x === x && current.at.y === y) return current;
      const next = { ...current, at: { grid: key, x, y } };
      heldRef.current = next;
      setHeld(next);
      return next;
    }
    return current;
  }, []);

  // While an item is held, the pointer is tracked on the window: the item's own button
  // leaves the DOM when it is picked up, so it can't keep pointer capture.
  useEffect(() => {
    if (held === null) return;
    const onMove = (event: PointerEvent) => {
      const active = gesture.current;
      if (
        active &&
        active.pointerId === event.pointerId &&
        Math.hypot(event.clientX - active.startX, event.clientY - active.startY) >= DRAG_THRESHOLD_PX
      ) {
        active.moved = true;
      }
      aim(event.clientX, event.clientY);
    };
    const onUp = (event: PointerEvent) => {
      const active = gesture.current;
      if (active === null || active.pointerId !== event.pointerId) return;
      gesture.current = null;
      // A drag drops on release (and goes back if it doesn't fit); a plain click keeps holding.
      if (active.moved && !tryPlace()) cancel();
    };
    const onDown = (event: PointerEvent) => {
      // A second click while holding places the item, like the original's click-to-place.
      if (gesture.current !== null || event.button !== 0) return;
      const overGrid = (["player", "chest"] as const).some((key) => gridRefs.current[key]?.contains(event.target as Node));
      if (overGrid) {
        event.preventDefault();
        tryPlace(aim(event.clientX, event.clientY) ?? undefined);
      }
    };
    const onCancel = () => {
      gesture.current = null;
      cancel();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [held !== null, aim, cancel, tryPlace]); // eslint-disable-line react-hooks/exhaustive-deps -- rebind only when holding starts or stops

  // R rotates the held item from anywhere (the original reads the key globally while the inventory is open).
  useEffect(() => {
    if (held === null) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]") !== null;
      if (typing || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== "r") return;
      event.preventDefault();
      rotate();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [held !== null, rotate]); // eslint-disable-line react-hooks/exhaustive-deps -- rebind only when holding starts or stops

  /** Keyboard control while holding: arrows move (crossing between the two grids), Enter places, Escape cancels. */
  const onAppKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (held === null) return;
    const size = footprint({ def: held.item.def, rotated: held.rotated });
    const { grid, x, y } = held.at;
    const bounds = SIZES[grid];
    let next: Held["at"] | null = null;

    if (event.key === "ArrowLeft") {
      next = x > 0 ? { grid, x: x - 1, y } : grid === "chest" ? { grid: "player", x: PLAYER_GRID.columns - size.w, y } : null;
    } else if (event.key === "ArrowRight") {
      next = x < bounds.columns - size.w ? { grid, x: x + 1, y } : grid === "player" ? { grid: "chest", x: 0, y } : null;
    } else if (event.key === "ArrowUp") {
      next = y > 0 ? { grid, x, y: y - 1 } : null;
    } else if (event.key === "ArrowDown") {
      next = y < bounds.rows - size.h ? { grid, x, y: y + 1 } : null;
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      tryPlace();
      return;
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    } else {
      return;
    }

    event.preventDefault();
    if (next) {
      // Keep the item inside the grid it moved into (the two grids have different widths).
      const nb = SIZES[next.grid];
      setHeld({ ...held, at: { grid: next.grid, x: Math.min(next.x, nb.columns - size.w), y: Math.min(next.y, nb.rows - size.h) } });
    }
  };

  const onItemKeyDown = (event: KeyboardEvent<HTMLButtonElement>, item: PlacedItem, from: GridKey) => {
    if (held !== null) return;
    // Stop the container's own handler from treating this key as a "place" press.
    event.stopPropagation();
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pickUp(item, from);
      appRef.current?.focus();
    } else if (event.key.toLowerCase() === "u" || event.key === "ContextMenu") {
      event.preventDefault();
      consumeItem(item, from);
    }
  };

  const position = (x: number, y: number, w: number, h: number, key: GridKey): CSSProperties => {
    const { columns, rows } = SIZES[key];
    return {
      left: `${(x / columns) * 100}%`,
      top: `${(y / rows) * 100}%`,
      width: `${(w / columns) * 100}%`,
      height: `${(h / rows) * 100}%`,
    };
  };

  const renderGrid = (key: GridKey) => {
    const grid = grids[key];
    const { columns, rows } = SIZES[key];
    const ghostHere = held !== null && held.at.grid === key;
    const ghostCheck = ghostHere ? grid.canPlace(held.item.def, held.at.x, held.at.y, held.rotated) : null;
    const ghostSize = held ? footprint({ def: held.item.def, rotated: held.rotated }) : null;

    return (
      <div className="min-w-0">
        <p className="label mb-2 flex justify-between">
          <span>{LABELS[key]}</span>
          <span className="text-faint">
            {columns} × {rows}
          </span>
        </p>
        <div
          ref={(element) => {
            gridRefs.current[key] = element;
          }}
          className="relative w-full touch-none select-none border border-line/20 bg-ink"
          style={{
            aspectRatio: `${columns} / ${rows}`,
            backgroundImage:
              "linear-gradient(to right, rgb(var(--line) / 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--line) / 0.07) 1px, transparent 1px)",
            backgroundSize: `${100 / columns}% ${100 / rows}%`,
          }}
          aria-label={`${LABELS[key]} grid, ${columns} columns by ${rows} rows`}
          role="group"
        >
          {[...grid.items.values()].map((item) => {
            const data = itemData(item);
            const Icon = itemIcons[data.icon];
            const size = footprint(item);
            return (
              <button
                key={item.uid}
                type="button"
                ref={(element) => {
                  if (element) itemButtons.current.set(item.uid, element);
                  else itemButtons.current.delete(item.uid);
                }}
                className={`absolute flex flex-col items-center justify-center gap-0.5 overflow-hidden border border-line/25 bg-raised p-0.5 text-fg hover:border-path focus-visible:border-path focus-visible:outline-none ${
                  data.kind === "weapon" ? "text-path" : data.kind === "potion" ? "text-signal" : "text-fg"
                }`}
                style={position(item.x, item.y, size.w, size.h, key)}
                title={`${data.name}: ${data.desc}`}
                aria-label={`${data.name}, ${data.desc}, ${size.w} by ${size.h} cells. Enter to pick up, U to use.`}
                onPointerDown={(event) => {
                  if (held !== null || event.button !== 0) return;
                  event.preventDefault();
                  const rect = gridRefs.current[key]?.getBoundingClientRect();
                  const grab = rect
                    ? {
                        dx: Math.floor(((event.clientX - rect.left) / rect.width) * columns) - item.x,
                        dy: Math.floor(((event.clientY - rect.top) / rect.height) * rows) - item.y,
                      }
                    : { dx: 0, dy: 0 };
                  gesture.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
                  pickUp(item, key, grab);
                }}
                onPointerEnter={() => setHovered(`${data.name} · ${data.desc} · ${size.w}×${size.h}`)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(`${data.name} · ${data.desc} · ${size.w}×${size.h}`)}
                onBlur={() => setHovered(null)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  if (held === null) consumeItem(item, key);
                }}
                onKeyDown={(event) => onItemKeyDown(event, item, key)}
              >
                <Icon className="h-[55%] max-h-6 w-[55%] max-w-6 shrink-0" />
              </button>
            );
          })}
          {ghostHere && ghostSize && (
            <div
              aria-hidden
              className={`pointer-events-none absolute z-10 flex items-center justify-center border-2 bg-raised/90 ${
                flash || !ghostCheck?.ok ? "border-danger text-danger" : "border-signal text-signal"
              } ${flash ? "bg-danger/30" : ""}`}
              style={{
                ...position(held.at.x, held.at.y, ghostSize.w, ghostSize.h, key),
                transition: reducedMotion ? "none" : "left 90ms cubic-bezier(.16,1,.3,1), top 90ms cubic-bezier(.16,1,.3,1)",
              }}
            >
              {(() => {
                const Icon = itemIcons[itemData(held.item).icon];
                return <Icon className="h-[55%] max-h-6 w-[55%] max-w-6" />;
              })()}
            </div>
          )}
        </div>
      </div>
    );
  };

  const activeEffects = effects.filter((effect) => effect.until > now);

  return (
    <div
      ref={appRef}
      tabIndex={-1}
      onKeyDown={onAppKeyDown}
      className="mx-auto max-w-[44rem] font-mono outline-none"
      aria-label="Tetris inventory showcase"
      role="group"
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex min-w-[12rem] flex-1 items-center gap-3" aria-label={`Health ${health} of ${MAX_HEALTH}`} role="group">
          <span className="label">Health</span>
          <span className="relative h-1.5 flex-1 bg-line/10" aria-hidden>
            <span
              className={`absolute inset-y-0 left-0 ${health > 30 ? "bg-signal" : "bg-danger"}`}
              style={{ width: `${health}%`, transition: reducedMotion ? "none" : "width 300ms cubic-bezier(.16,1,.3,1)" }}
            />
          </span>
          <span className="w-8 text-right text-sm text-fg">{health}</span>
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="Active potion effects" role="group">
          {activeEffects.length === 0 ? (
            <span className="text-xs text-faint">no active effects</span>
          ) : (
            activeEffects.map((effect) => (
              <span key={effect.name} className="chip text-signal">
                {effect.name} {Math.ceil((effect.until - now) / 1000)}s
              </span>
            ))
          )}
        </div>
      </div>

      <div className="grid grid-cols-[8fr_5fr] gap-3 md:gap-6">
        {renderGrid("player")}
        {renderGrid("chest")}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn" onClick={rotate} disabled={held === null}>
          Rotate <kbd className="text-faint">R</kbd>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const seed = chestSeed + 1;
            setChestSeed(seed);
            setHeld(null);
            setGrids((current) => ({ ...current, chest: fillChest(seed) }));
            setAnnouncement("Opened a new chest with 10 random items.");
          }}
        >
          New chest
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setHeld(null);
            setHealth(MAX_HEALTH);
            setEffects([]);
            setGrids({ player: new InventoryGrid(PLAYER_GRID.columns, PLAYER_GRID.rows), chest: fillChest(chestSeed) });
            setAnnouncement("Reset.");
          }}
        >
          Reset
        </button>
        <label className="chip cursor-pointer">
          <input type="checkbox" checked={showData} onChange={(event) => setShowData(event.target.checked)} /> Show grid data
        </label>
      </div>
      <p className="mt-3 min-h-[1.25rem] text-xs text-muted" aria-hidden>
        {hovered ?? announcement}
      </p>
      <div></div>

      {showData && (
        <div className="mt-4 grid gap-4 overflow-x-auto text-[10px] text-muted sm:grid-cols-[8fr_5fr]" aria-label="Underlying slot arrays">
          {(["player", "chest"] as const).map((key) => (
            <div key={key} className="grid gap-px" style={{ gridTemplateColumns: `repeat(${SIZES[key].columns}, minmax(1.6rem, 1fr))` }}>
              {grids[key].slots.map((uid, index) => (
                <span key={index} className={`p-0.5 text-center ${uid === null ? "bg-raised text-faint" : "bg-path/15 text-fg"}`}>
                  {uid === null ? "·" : (grids[key].items.get(uid)?.def.id.slice(0, 3) ?? "?")}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {health === 0 && (
        <p className="mt-3 text-sm text-danger">Health reached zero. Probably shouldn't have eaten that sword. Reset to try again.</p>
      )}
    </div>
  );
}
