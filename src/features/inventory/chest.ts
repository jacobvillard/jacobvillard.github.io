import { mulberry32, randomInt } from "@/lib/pathfinding/random";
import { InventoryGrid } from "./inventoryGrid";
import { inventoryItems } from "./items";

/** On-screen sizes of the original grids (GridInv is drawn height × width). */
export const PLAYER_GRID = { columns: 8, rows: 10 } as const;
export const CHEST_GRID = { columns: 5, rows: 10 } as const;

/** Chest.numberOfItemsToSpawn and the failure cap in Chest.AddItems. */
export const CHEST_ITEMS = 10;
const MAX_FAILS = 30;

/**
 * Fills a chest like Chest.AddItems: pick a random item, place it at the first
 * free spot (unrotated), and stop after 10 items or 30 failed placements.
 * Seeded, so a given seed always produces the same chest.
 */
export function fillChest(seed: number): InventoryGrid {
  const rng = mulberry32(seed);
  const grid = new InventoryGrid(CHEST_GRID.columns, CHEST_GRID.rows);
  let fails = 0;

  for (let n = 0; n < CHEST_ITEMS && fails < MAX_FAILS; n += 1) {
    const def = inventoryItems[randomInt(rng, 0, inventoryItems.length)];
    let placed = false;

    for (let x = 0; x < grid.width && !placed; x += 1) {
      for (let y = 0; y < grid.height && !placed; y += 1) {
        if (grid.canPlace(def, x, y, false).ok) {
          // The seed is part of the id: items from earlier chests may already sit in the player's inventory.
          placed = grid.place({ uid: `chest-${seed}-${n}`, def, x, y, rotated: false });
        }
      }
    }

    if (!placed) {
      fails += 1;
    }
  }

  return grid;
}
