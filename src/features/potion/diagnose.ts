import { approximately, describeIngredient } from "./brew";
import { LIQUIDS, type CauldronContents, type Recipe } from "./types";

/** How far a cauldron is from one recipe, as a list of readable differences. */
export interface Diagnosis {
  recipe: Recipe;
  differences: string[];
}

function differences(recipe: Recipe, c: CauldronContents): string[] {
  const out: string[] = [];
  if (recipe.requiresBoiled && !c.boiled) out.push("boil the cauldron");
  if (!recipe.requiresBoiled && c.boiled) out.push("must not be boiled");

  for (const liquid of LIQUIDS) {
    const expected = recipe.liquids[liquid] ?? 0;
    const actual = c.liquids[liquid] ?? 0;
    if (!approximately(actual, expected)) {
      out.push(expected === 0 ? `no ${liquid.toLowerCase()}` : `${liquid.toLowerCase()} ${actual.toFixed(2)} → ${expected}`);
    }
  }

  const ids = new Set([...Object.keys(recipe.ingredients), ...Object.keys(c.ingredients)]);
  for (const id of ids) {
    const expected = recipe.ingredients[id] ?? 0;
    const actual = c.ingredients[id] ?? 0;
    if (expected === actual) continue;
    const name = describeIngredient(id);
    out.push(expected === 0 ? `remove ${name}` : actual === 0 ? `needs ${expected} × ${name}` : `${name}: ${actual} → ${expected}`);
  }
  return out;
}

/**
 * Finds the recipe the cauldron is closest to (fewest differences, first in
 * recipe order on ties) and says what is different. Used to explain a missed
 * brew; the actual matching is PotionRecipeBook.Matches in brew.ts.
 */
export function closestRecipe(
  recipes: readonly Recipe[],
  c: CauldronContents,
  filter: (r: Recipe) => boolean = () => true,
): Diagnosis | null {
  let best: Diagnosis | null = null;
  for (const recipe of recipes) {
    if (!filter(recipe)) continue;
    const diff = differences(recipe, c);
    if (best === null || diff.length < best.differences.length) best = { recipe, differences: diff };
  }
  return best;
}
