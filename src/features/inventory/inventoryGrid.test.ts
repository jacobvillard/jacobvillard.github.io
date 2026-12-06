import { describe, expect, it } from "vitest";
import { InventoryGrid, type ItemDef } from "./inventoryGrid";

const bar: ItemDef = { id: "bar", name: "Bar", kind: "weapon", width: 1, height: 3 };
const block: ItemDef = { id: "block", name: "Block", kind: "food", width: 2, height: 2 };

describe("InventoryGrid", () => {
  it("reports explicit bounds failures", () => {
    const grid = new InventoryGrid(2, 2);
    expect(grid.canPlace(block, 1, 0, false)).toMatchObject({ ok: false, reason: "out-of-bounds" });
  });

  it("rejects overlaps", () => {
    const grid = new InventoryGrid(3, 3);
    expect(grid.place({ uid: "one", def: block, x: 0, y: 0, rotated: false })).toBe(true);
    expect(grid.canPlace(bar, 1, 0, false)).toMatchObject({ ok: false, reason: "overlap" });
  });

  it("swaps a rotated footprint", () => {
    const grid = new InventoryGrid(3, 2);
    expect(grid.canPlace(bar, 0, 0, true).cells).toHaveLength(3);
    expect(grid.canPlace(bar, 0, 0, true).ok).toBe(true);
    expect(grid.canPlace(bar, 0, 0, false).ok).toBe(false);
  });

  it("keeps an item in place when a move fails", () => {
    const grid = new InventoryGrid(3, 3);
    grid.place({ uid: "one", def: block, x: 0, y: 0, rotated: false });
    expect(grid.move("one", 2, 2, false)).toBe(false);
    expect(grid.itemAt(0, 0)?.uid).toBe("one");
  });

  it("clears every covered slot on remove", () => {
    const grid = new InventoryGrid(3, 3);
    grid.place({ uid: "one", def: block, x: 0, y: 0, rotated: false });
    grid.remove("one");
    expect(grid.slots.every((slot) => slot === null)).toBe(true);
  });

  it("finds the first row-major fit", () => {
    const grid = new InventoryGrid(3, 2);
    grid.place({ uid: "one", def: block, x: 0, y: 0, rotated: false });
    expect(grid.findFirstFit({ ...bar, height: 1, width: 1 })).toEqual({ x: 2, y: 0, rotated: false });
  });

  it("auto-sorts a fitting set", () => {
    const grid = new InventoryGrid(4, 3);
    grid.place({ uid: "one", def: block, x: 2, y: 1, rotated: false });
    grid.place({ uid: "two", def: bar, x: 0, y: 0, rotated: false });
    expect(grid.autoSort()).toEqual([]);
    expect(grid.items.size).toBe(2);
  });
});
