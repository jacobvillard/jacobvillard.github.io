import { describe, expect, it } from "vitest";
import { addIngredient, addLiquid, boil, emptyCauldron, findRecipe, isReachable, petalId } from "./brew";
import { closestRecipe } from "./diagnose";
import { recipes } from "./recipes";

/** Tests against the real recipe data extracted from PotionRecipeBook.asset. */
describe("extracted recipe book", () => {
  it("has the game's 42 recipes with unique names, all requiring a boil", () => {
    expect(recipes).toHaveLength(42);
    expect(new Set(recipes.map((r) => r.name)).size).toBe(42);
    expect(recipes.every((r) => r.requiresBoiled)).toBe(true);
  });

  it("brews Health from the real recipe: water 1, honey 1, 2 dried rose petals, boiled", () => {
    let c = addLiquid(addLiquid(emptyCauldron(), "Water", 1), "Honey", 1);
    c = addIngredient(c, petalId("Rose", "Dried"), 2);
    expect(findRecipe(recipes, c)).toBeNull();
    expect(findRecipe(recipes, boil(c))?.name).toBe("Health");
  });

  it("only Health is brewable with the ingredients the game can currently produce", () => {
    expect(recipes.filter(isReachable).map((r) => r.name)).toEqual(["Health"]);
  });

  it("explains a near miss", () => {
    let c = addLiquid(emptyCauldron(), "Water", 1);
    c = boil(addIngredient(c, petalId("Rose", "Dried"), 2));
    const diagnosis = closestRecipe(recipes, c, isReachable);
    expect(diagnosis?.recipe.name).toBe("Health");
    expect(diagnosis?.differences).toEqual(["honey 0.00 → 1"]);
  });
});
