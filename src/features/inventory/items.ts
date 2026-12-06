import type { ItemDef } from "./inventoryGrid";

/** Definitions used by the browser inventory demonstration. */
export const inventoryItems: ItemDef[] = [
  { id: "sword", name: "Sword", kind: "weapon", width: 1, height: 3 },
  { id: "rifle", name: "Rifle", kind: "weapon", width: 2, height: 4 },
  { id: "health", name: "Health potion", kind: "potion", width: 1, height: 1 },
  { id: "buff", name: "Buff potion", kind: "potion", width: 1, height: 2 },
  { id: "apple", name: "Apple", kind: "food", width: 1, height: 1 },
  { id: "rations", name: "Rations", kind: "food", width: 2, height: 2 },
  { id: "shield", name: "Shield", kind: "weapon", width: 2, height: 2 },
  { id: "bread", name: "Travel bread", kind: "food", width: 2, height: 1 },
];

/** Looks up a demo item definition by its stable id. */
export function getInventoryItem(id: string): ItemDef {
  const item = inventoryItems.find((candidate) => candidate.id === id);

  if (item === undefined) {
    throw new Error(`Unknown inventory item: ${id}`);
  }

  return item;
}
