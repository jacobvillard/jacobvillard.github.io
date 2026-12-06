import { describe, expect, it } from "vitest";
import {
  addEssence,
  addIngredient,
  addLiquid,
  boil,
  canBoil,
  crush,
  describeIngredient,
  emptyCauldron,
  findRecipe,
  isReachable,
  petalId,
} from "./brew";
import type { Recipe } from "./types";

const recipes: readonly Recipe[] = [
  { name: "Health", requiresBoiled: true, liquids: { Water: 1, Honey: 1 }, ingredients: { "petal:Rose:Dried": 2 } },
  {
    name: "Strength",
    requiresBoiled: true,
    liquids: { Honey: 1 },
    ingredients: { "ingredient:emberroot:cooked": 2, "ingredient:rose:dust": 1 },
  },
  {
    name: "Gigantism",
    requiresBoiled: true,
    liquids: { Milk: 1 },
    ingredients: { "ingredient:emberroot:cooked": 2, "ingredient:rose:dust": 1 },
  },
];

function healthCauldron() {
  let cauldron = emptyCauldron();
  cauldron = addLiquid(cauldron, "Water", 1);
  cauldron = addLiquid(cauldron, "Honey", 1);
  cauldron = addIngredient(cauldron, petalId("Rose", "Dried"), 2);
  return cauldron;
}

describe("brewing rules", () => {
  it("matches brewed Health", () => {
    expect(findRecipe(recipes, boil(healthCauldron()))?.name).toBe("Health");
  });

  it("rejects unboiled, extra, missing, and wrong-state Health contents", () => {
    expect(findRecipe(recipes, healthCauldron())).toBeNull();
    expect(findRecipe(recipes, boil(addIngredient(healthCauldron(), "ingredient:rose:dust")))).toBeNull();
    expect(findRecipe(recipes, boil(addIngredient(addLiquid(emptyCauldron(), "Water", 1), petalId("Rose", "Dried"), 1)))).toBeNull();
    let fresh = emptyCauldron();
    fresh = addLiquid(fresh, "Water", 1);
    fresh = addLiquid(fresh, "Honey", 1);
    fresh = addIngredient(fresh, petalId("Rose", "Fresh"), 2);
    expect(findRecipe(recipes, boil(fresh))).toBeNull();
  });

  it("rejects the wrong liquid amount", () => {
    let cauldron = emptyCauldron();
    cauldron = addLiquid(cauldron, "Water", 0.5);
    cauldron = addLiquid(cauldron, "Honey", 1);
    cauldron = addIngredient(cauldron, petalId("Rose", "Dried"), 2);
    expect(findRecipe(recipes, boil(cauldron))).toBeNull();
  });

  it("distinguishes Strength and Gigantism only by liquid", () => {
    let honey = emptyCauldron();
    honey = addLiquid(honey, "Honey", 1);
    honey = addIngredient(honey, "ingredient:emberroot:cooked", 2);
    honey = addIngredient(honey, "ingredient:rose:dust");
    let milk = emptyCauldron();
    milk = addLiquid(milk, "Milk", 1);
    milk = addIngredient(milk, "ingredient:emberroot:cooked", 2);
    milk = addIngredient(milk, "ingredient:rose:dust");
    expect(findRecipe(recipes, boil(honey))?.name).toBe("Strength");
    expect(findRecipe(recipes, boil(milk))?.name).toBe("Gigantism");
  });

  it("returns the first matching recipe", () => {
    const duplicate = { ...recipes[0], name: "Later Health" };
    expect(findRecipe([recipes[0], duplicate], boil(healthCauldron()))?.name).toBe("Health");
  });

  it("clamps each liquid independently", () => {
    let cauldron = addLiquid(emptyCauldron(), "Water", 1.5);
    cauldron = addLiquid(cauldron, "Honey", 1);
    expect(cauldron.liquids).toEqual({ Water: 1, Honey: 1 });
  });

  it("adds only one Honey or Milk essence", () => {
    const first = addEssence(emptyCauldron(), "Honey");
    const second = addEssence(first.cauldron, "Honey");
    const water = addEssence(emptyCauldron(), "Water");
    expect(first.added).toBe(true);
    expect(second.added).toBe(false);
    expect(water.added).toBe(false);
  });

  it("cannot boil an empty cauldron", () => {
    expect(canBoil(emptyCauldron())).toBe(false);
  });

  it("crushes exactly three petals of one type", () => {
    expect(crush(["Rose", "PinkDaisy", "Rose"])).toBeNull();
    expect(crush(["Rose", "Rose"])).toBeNull();
    expect(crush(["Rose", "Rose", "Rose"])).toEqual({ dust: "ingredient:rose:dust", type: "Rose" });
  });

  it("creates readable ingredient labels", () => {
    expect(describeIngredient("petal:PinkDaisy:Fresh")).toBe("Fresh Pink Daisy petal");
    expect(describeIngredient("essence_honey")).toBe("honey essence");
    expect(describeIngredient("ingredient:rose:dust")).toBe("rose dust");
  });

  it("recognizes only reachable recipe ingredients", () => {
    expect(isReachable(recipes[0])).toBe(true);
    expect(isReachable(recipes[1])).toBe(false);
  });

  it("does not mutate inputs", () => {
    const cauldron = emptyCauldron();
    const recipe: Recipe = recipes[0];
    const beforeCauldron = JSON.stringify(cauldron);
    const beforeRecipe = JSON.stringify(recipe);
    addLiquid(cauldron, "Water", 1);
    addIngredient(cauldron, "ingredient:rose:dust");
    findRecipe([recipe], cauldron);
    expect(JSON.stringify(cauldron)).toBe(beforeCauldron);
    expect(JSON.stringify(recipe)).toBe(beforeRecipe);
  });
});
