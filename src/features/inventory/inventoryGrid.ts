/** A rectangular item definition used by the inventory placement rules. */
export interface ItemDef {
  id: string;
  name: string;
  kind: "weapon" | "potion" | "food";
  width: number;
  height: number;
}

/** An item and its origin in an inventory grid. */
export interface PlacedItem {
  uid: string;
  def: ItemDef;
  x: number;
  y: number;
  rotated: boolean;
}

/** The result of checking whether an item can occupy a location. */
export interface PlacementCheck {
  ok: boolean;
  reason?: "out-of-bounds" | "overlap";
  cells: Array<{ x: number; y: number }>;
}

/** Returns an item's dimensions after its optional quarter-turn rotation. */
export function footprint(item: Pick<PlacedItem, "def" | "rotated">): { w: number; h: number } {
  if (item.rotated) {
    return { w: item.def.height, h: item.def.width };
  }

  return { w: item.def.width, h: item.def.height };
}

/** A compact grid whose slots store item ids while item data lives in a map. */
export class InventoryGrid {
  public readonly slots: Array<string | null>;
  public readonly items = new Map<string, PlacedItem>();

  public constructor(
    public readonly width: number,
    public readonly height: number,
  ) {
    this.slots = Array.from({ length: width * height }, () => null);
  }

  /** Checks every requested cell, with an explicit boundary test before reading slots. */
  public canPlace(def: ItemDef, x: number, y: number, rotated: boolean, ignoreUid?: string): PlacementCheck {
    const size = footprint({ def, rotated });
    const cells: Array<{ x: number; y: number }> = [];

    for (let row = 0; row < size.h; row += 1) {
      for (let column = 0; column < size.w; column += 1) {
        const cellX = x + column;
        const cellY = y + row;

        if (cellX < 0 || cellY < 0 || cellX >= this.width || cellY >= this.height) {
          return { ok: false, reason: "out-of-bounds", cells };
        }

        cells.push({ x: cellX, y: cellY });
        const occupant = this.slots[this.index(cellX, cellY)];

        if (occupant !== null && occupant !== ignoreUid) {
          return { ok: false, reason: "overlap", cells };
        }
      }
    }

    return { ok: true, cells };
  }

  /** Adds an item when its complete footprint is available. */
  public place(item: PlacedItem): boolean {
    if (this.items.has(item.uid)) {
      return false;
    }

    const check = this.canPlace(item.def, item.x, item.y, item.rotated);

    if (!check.ok) {
      return false;
    }

    this.items.set(item.uid, { ...item });
    this.fill(item.uid, check.cells);
    return true;
  }

  /** Removes an item and clears every slot it occupied. */
  public remove(uid: string): PlacedItem | undefined {
    const item = this.items.get(uid);

    if (item === undefined) {
      return undefined;
    }

    const cells = this.cellsFor(item);

    for (const cell of cells) {
      this.slots[this.index(cell.x, cell.y)] = null;
    }

    this.items.delete(uid);
    return item;
  }

  /** Moves an item atomically: a failed request leaves its original position intact. */
  public move(uid: string, x: number, y: number, rotated: boolean): boolean {
    const item = this.items.get(uid);

    if (item === undefined) {
      return false;
    }

    const check = this.canPlace(item.def, x, y, rotated, uid);

    if (!check.ok) {
      return false;
    }

    for (const cell of this.cellsFor(item)) {
      this.slots[this.index(cell.x, cell.y)] = null;
    }

    const moved: PlacedItem = { ...item, x, y, rotated };
    this.items.set(uid, moved);
    this.fill(uid, check.cells);
    return true;
  }

  /** Gets the item covering a cell, if one exists. */
  public itemAt(x: number, y: number): PlacedItem | undefined {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      return undefined;
    }

    const uid = this.slots[this.index(x, y)];
    return uid === null ? undefined : this.items.get(uid);
  }

  /** Finds the first row-major position at either orientation. */
  public findFirstFit(def: ItemDef): { x: number; y: number; rotated: boolean } | undefined {
    for (const rotated of [false, true]) {
      for (let y = 0; y < this.height; y += 1) {
        for (let x = 0; x < this.width; x += 1) {
          if (this.canPlace(def, x, y, rotated).ok) {
            return { x, y, rotated };
          }
        }
      }
    }

    return undefined;
  }

  /** Re-packs items by descending area and returns any that do not fit. */
  public autoSort(): PlacedItem[] {
    const ordered = [...this.items.values()].sort((left, right) => {
      return right.def.width * right.def.height - left.def.width * left.def.height;
    });
    const failed: PlacedItem[] = [];
    this.items.clear();
    this.slots.fill(null);

    for (const item of ordered) {
      const fit = this.findFirstFit(item.def);

      if (fit === undefined || !this.place({ ...item, ...fit })) {
        failed.push(item);
      }
    }

    return failed;
  }

  private index(x: number, y: number): number {
    return y * this.width + x;
  }

  private cellsFor(item: PlacedItem): Array<{ x: number; y: number }> {
    const size = footprint(item);
    const cells: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < size.h; y += 1) {
      for (let x = 0; x < size.w; x += 1) {
        cells.push({ x: item.x + x, y: item.y + y });
      }
    }

    return cells;
  }

  private fill(uid: string, cells: Array<{ x: number; y: number }>): void {
    for (const cell of cells) {
      this.slots[this.index(cell.x, cell.y)] = uid;
    }
  }
}
