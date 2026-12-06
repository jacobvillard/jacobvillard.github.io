/**
 * Types for the Potion Shop brewing showcase. They mirror the Unity project:
 * `LiquidIngredient` (POTIONS/LiquidType.cs), `PetalType`/`PetalState`
 * (POTIONS/Petal.cs) and `PotionRecipe` (POTIONS/PotionRecipeBook.cs).
 */
export type Liquid = "Water" | "Milk" | "Honey";
export type PetalType = "WhiteDaisy" | "PinkDaisy" | "Rose";
export type PetalState = "Fresh" | "Dried" | "Cooked";

export const LIQUIDS: readonly Liquid[] = ["Water", "Milk", "Honey"];
export const PETAL_TYPES: readonly PetalType[] = ["WhiteDaisy", "PinkDaisy", "Rose"];

/**
 * A recipe from PotionRecipeBook.asset. Petals are already folded into
 * `ingredients` using the game's id format (`petal:Rose:Dried`), exactly as
 * PotionRecipeBook.Matches merges them before comparing.
 */
export interface Recipe {
  name: string;
  requiresBoiled: boolean;
  /** Liquid amounts; a missing liquid means 0. */
  liquids: Partial<Record<Liquid, number>>;
  /** Ingredient id → required count (petals, dusts, essences, other ingredients). */
  ingredients: Record<string, number>;
}

/** What is currently in the cauldron. */
export interface CauldronContents {
  boiled: boolean;
  liquids: Partial<Record<Liquid, number>>;
  ingredients: Record<string, number>;
}
