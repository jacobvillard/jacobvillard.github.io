import type { ShowcaseId } from "./types";

export interface ShowcaseInfo {
  title: string;
  /** One sentence: what the visitor can do. */
  instructions: string;
  /** The original Unity files this browser version was derived from (public GitHub links). */
  sources: { label: string; href: string }[];
  /** Honest list of where the browser version differs from the original. */
  simplified: string[];
}

const ASTAR = "https://github.com/jacobvillard/Astar/blob/main/Assets";
const INVENTORY =
  "https://github.com/jacobvillard/InventorySystemV2/blob/main/InventorySystemV2/InventorySystemV2/Assets/Scripts/Inventory";
const POTION = "https://github.com/jacobvillard/PotionShop/blob/main/Assets";

/**
 * Copy for the interactive case study showcases. Each is a small TypeScript
 * re-implementation written for this site from the original C# source; the
 * frame around it says so and links every file it was derived from.
 */
export const showcases: Record<ShowcaseId, ShowcaseInfo> = {
  astar: {
    title: "Hierarchical A* viewer",
    instructions: "Draw or erase walls, drag the start and goal, and switch between flat A* and hierarchical A* to compare the searches.",
    sources: [
      { label: "AgentNav.cs", href: `${ASTAR}/Scripts/Agent/AgentNav.cs` },
      { label: "GridCreator.cs", href: `${ASTAR}/Scripts/Grid/GridCreator.cs` },
      { label: "AgentNavEditor.cs", href: `${ASTAR}/Editor/AgentNavEditor.cs` },
    ],
    simplified: [
      "Clusters are 10 × 10 cells, as in the original, but the grid is smaller so it fits on screen.",
      "Each open run of cells along a cluster border gets one entrance node; the original treats every walkable border cell as an entrance.",
      "The open set is a binary heap, and a single path is searched at once instead of the original's time-sliced agents.",
    ],
  },
  inventory: {
    title: "Tetris inventory",
    instructions:
      "Click an item to pick it up and click again to place it, or drag it between the chest and your inventory. Press R to rotate the held item; a placement that doesn't fit flashes red.",
    sources: [
      { label: "GridInv.cs", href: `${INVENTORY}/GridInv.cs` },
      { label: "InventoryController.cs", href: `${INVENTORY}/InventoryController.cs` },
      { label: "chest.cs", href: `${INVENTORY}/chest.cs` },
      { label: "ItemData.cs", href: `${INVENTORY}/ItemData.cs` },
    ],
    simplified: [
      "Uses the original's 19 items with their real sizes, and its 10 × 8 inventory and 10 × 5 chest; the hotbar, the player and using items (health and potion effects) are left out.",
      "Item art comes from licensed asset packs, so it's replaced by simple icons.",
      "Keyboard controls and a grid-data view are additions for this site.",
    ],
  },
  potion: {
    title: "Brewing station",
    instructions:
      "Pour liquids, prepare petals, grind them into dust, boil the cauldron, then strike it with the staff. The cauldron checks your mix against all 42 of the game's recipes.",
    sources: [
      { label: "PotionRecipeBook.cs", href: `${POTION}/Scripts/POTIONS/PotionRecipeBook.cs` },
      { label: "PotionRecipeBook.asset", href: `${POTION}/Resources/PotionRecipeBook.asset` },
      { label: "Cauldron.cs", href: `${POTION}/Scripts/POTIONS/Cauldron.cs` },
      { label: "MortarStation.cs", href: `${POTION}/Scripts/POTIONS/MortarStation.cs` },
      { label: "Wobble.cs", href: `${POTION}/Scripts/Wobble.cs` },
      { label: "PotionRecipeBookTests.cs", href: `${POTION}/Tests/Editor/PotionRecipeBookTests.cs` },
    ],
    simplified: [
      "The recipes are extracted directly from the game's recipe asset, and matching follows PotionRecipeBook.Matches exactly.",
      "The liquid is a 2D cross-section with a spring-based surface; the game uses a 3D shader with Wobble.cs. The wobble constants and liquid colours are the game's own.",
      "Timers are shortened: drying, cooking and boiling take 10, 10 and 8 seconds in the game.",
      "Only ingredients the game can already produce are offered (petals, petal dust and essences). Recipes that need other herbs are listed but can't be brewed yet, in the game or here.",
    ],
  },
};
