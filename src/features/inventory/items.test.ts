import { describe, expect, it } from "vitest";
import { CHEST_GRID, CHEST_ITEMS, fillChest } from "./chest";
import { getInventoryItem, healthChange, inventoryItems } from "./items";

describe("inventory items (InventorySystemV2 ItemData)", () => {
  it("has the original 19 items with unique ids", () => {
    expect(inventoryItems).toHaveLength(19);
    expect(new Set(inventoryItems.map((item) => item.id)).size).toBe(19);
  });

  it("draws sizes swapped like Item.Set: Nexus (width 3, height 1) is 1 column × 3 rows", () => {
    expect(getInventoryItem("Nexus")).toMatchObject({ width: 1, height: 3 });
    expect(getInventoryItem("Night Staff")).toMatchObject({ width: 2, height: 3 });
    expect(getInventoryItem("Phantom")).toMatchObject({ width: 1, height: 2 });
  });

  it("applies Controller.Interaction health changes", () => {
    expect(healthChange(getInventoryItem("Bread"))).toBe(1);
    expect(healthChange(getInventoryItem("heal"))).toBe(10);
    expect(healthChange(getInventoryItem("Speed"))).toBe(0);
    expect(healthChange(getInventoryItem("Nexus"))).toBe(-50);
  });
});

describe("fillChest (Chest.AddItems)", () => {
  it("is deterministic for a seed and never overlaps", () => {
    const a = fillChest(7);
    const b = fillChest(7);
    expect([...a.items.values()].map((i) => [i.def.id, i.x, i.y])).toEqual([...b.items.values()].map((i) => [i.def.id, i.x, i.y]));

    const covered = [...a.items.values()].reduce((sum, item) => sum + item.def.width * item.def.height, 0);
    expect(a.slots.filter((slot) => slot !== null)).toHaveLength(covered);
  });

  it("places at most ten unrotated items inside the 5 × 10 chest", () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const chest = fillChest(seed);
      expect(chest.width).toBe(CHEST_GRID.columns);
      expect(chest.height).toBe(CHEST_GRID.rows);
      expect(chest.items.size).toBeLessThanOrEqual(CHEST_ITEMS);
      expect(chest.items.size).toBeGreaterThan(0);
      expect([...chest.items.values()].every((item) => !item.rotated)).toBe(true);
    }
  });
});
