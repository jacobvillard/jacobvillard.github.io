import type { ItemDef } from "./inventoryGrid";

/** Extra data carried by the original ItemData ScriptableObjects. */
export interface InventoryItem extends ItemDef {
  /** The original tooltip text (ItemData.desc), e.g. "5 dmg" or "(10sec)". */
  desc: string;
  /** Which pictogram to draw (the original sprites come from licensed asset packs). */
  icon: "food" | "potion" | "dagger" | "blade" | "staff";
}

/**
 * The 19 items from InventorySystemV2 (Assets/ScriptableObj/ItemData), with the
 * original ids, descriptions and sizes.
 *
 * The original draws an item `height` cells wide and `width` cells tall
 * (Item.Set: sizeDelta = (height, width) × tile size), and GridInv does the
 * same with whole grids. Here `width`/`height` are the on-screen columns and
 * rows, so each value is the original ItemData field swapped: Nexus
 * (width 3, height 1) is one column wide and three rows tall, as in the game.
 */
export const inventoryItems: InventoryItem[] = [
  { id: "Bread", name: "Bread", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "Chicken", name: "Chicken", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "Cookie", name: "Cookie", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "Potato", name: "Potato", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "Pretzel", name: "Pretzel", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "Salmon", name: "Salmon", kind: "food", desc: "health +1", icon: "food", width: 1, height: 1 },
  { id: "heal", name: "Health potion", kind: "potion", desc: "(10hp)", icon: "potion", width: 1, height: 1 },
  { id: "Jump", name: "Jump potion", kind: "potion", desc: "(10sec)", icon: "potion", width: 1, height: 1 },
  { id: "Regeneration", name: "Regeneration potion", kind: "potion", desc: "(10sec)", icon: "potion", width: 1, height: 1 },
  { id: "Resistance", name: "Resistance potion", kind: "potion", desc: "(10sec)", icon: "potion", width: 1, height: 1 },
  { id: "Speed", name: "Speed potion", kind: "potion", desc: "(10sec)", icon: "potion", width: 1, height: 1 },
  { id: "Strength", name: "Strength potion", kind: "potion", desc: "(10sec)", icon: "potion", width: 1, height: 1 },
  { id: "Dagger", name: "Dagger", kind: "weapon", desc: "5 dmg", icon: "dagger", width: 1, height: 1 },
  { id: "Poision Dagger", name: "Poison dagger", kind: "weapon", desc: "7 dmg", icon: "dagger", width: 1, height: 1 },
  { id: "Phantom", name: "Phantom blade", kind: "weapon", desc: "15 dmg", icon: "blade", width: 1, height: 2 },
  { id: "Blood Staff", name: "Blood staff", kind: "weapon", desc: "30 dmg", icon: "staff", width: 1, height: 2 },
  { id: "Nexus", name: "Nexus sword", kind: "weapon", desc: "50 dmg", icon: "blade", width: 1, height: 3 },
  { id: "Night Staff", name: "Night staff", kind: "weapon", desc: "40 dmg", icon: "staff", width: 2, height: 3 },
  { id: "Sun Staff", name: "Sun staff", kind: "weapon", desc: "40 dmg", icon: "staff", width: 2, height: 3 },
];

const byId = new Map(inventoryItems.map((item) => [item.id, item]));

/** Looks up an item definition by its original ItemData id. */
export function getInventoryItem(id: string): InventoryItem {
  const item = byId.get(id);
  if (item === undefined) {
    throw new Error(`Unknown inventory item: ${id}`);
  }
  return item;
}

/** Health change when an item is used: Controller.Interaction in the original. */
export function healthChange(item: InventoryItem): number {
  if (item.kind === "weapon") {
    // "Eating" a weapon hurts: the damage is parsed from the description, as in the original.
    return -Number.parseInt(item.desc, 10);
  }
  if (item.kind === "food") return 1;
  return item.id === "heal" ? 10 : 0;
}
