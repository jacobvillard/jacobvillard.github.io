import { LIQUIDS, PETAL_TYPES, type CauldronContents, type Liquid, type PetalState, type PetalType, type Recipe } from "./types";

/** The number of petals crushed by MortarStation.PETALS_PER_BATCH. */
export const PETALS_PER_BATCH = 3;

/** The per-liquid limit from Cauldron.maxLiquidAmount. */
export const MAX_LIQUID = 1;

const PETAL_STATES: readonly PetalState[] = ["Fresh", "Dried", "Cooked"];

const DUST_IDS: Readonly<Record<PetalType, string>> = {
  Rose: "ingredient:rose:dust",
  PinkDaisy: "ingredient:pink-daisy:dust",
  WhiteDaisy: "ingredient:white-daisy:dust",
};

/** Ports Mathf.Approximately used by PotionRecipeBook.Matches. */
export function approximately(a: number, b: number): boolean {
  const difference = Math.abs(b - a);
  const tolerance = Math.max(0.000001 * Math.max(Math.abs(a), Math.abs(b)), Number.EPSILON * 8);
  return difference < tolerance;
}

/** Ports Petal.GetCauldronIngredientId. */
export function petalId(type: PetalType, state: PetalState): string {
  return `petal:${type}:${state}`;
}

/** Ports MortarStation's petal-type-to-dust-id mapping. */
export function dustId(type: PetalType): string {
  return DUST_IDS[type];
}

/** Ports the empty state created by Cauldron. */
export function emptyCauldron(): CauldronContents {
  return { boiled: false, liquids: {}, ingredients: {} };
}

/** Ports Cauldron.TryAddLiquid's per-liquid clamped addition. */
export function addLiquid(c: CauldronContents, liquid: Liquid, amount: number): CauldronContents {
  if (amount <= 0) {
    return cloneCauldron(c);
  }
  const current = c.liquids[liquid] ?? 0;
  const next = Math.min(MAX_LIQUID, current + amount);
  return {
    ...cloneCauldron(c),
    liquids: { ...c.liquids, [liquid]: next },
  };
}

/** Ports Cauldron.TryAddIngredient's ingredient-count addition. */
export function addIngredient(c: CauldronContents, id: string, count = 1): CauldronContents {
  if (count <= 0) {
    return cloneCauldron(c);
  }
  const current = c.ingredients[id] ?? 0;
  return {
    ...cloneCauldron(c),
    ingredients: { ...c.ingredients, [id]: current + count },
  };
}

/** Ports Cauldron.TryAddEssence. */
export function addEssence(c: CauldronContents, liquid: Liquid): { cauldron: CauldronContents; added: boolean } {
  if (liquid !== "Honey" && liquid !== "Milk") {
    return { cauldron: cloneCauldron(c), added: false };
  }
  const id = liquid === "Honey" ? "essence_honey" : "essence_milk";
  if ((c.ingredients[id] ?? 0) > 0) {
    return { cauldron: cloneCauldron(c), added: false };
  }
  return { cauldron: addIngredient(c, id), added: true };
}

/** Ports Cauldron's total-liquid calculation for BeginBoiling. */
export function totalLiquid(c: CauldronContents): number {
  let total = 0;
  for (const liquid of LIQUIDS) {
    total += c.liquids[liquid] ?? 0;
  }
  return total;
}

/** Ports Cauldron.BeginBoiling's eligibility check. */
export function canBoil(c: CauldronContents): boolean {
  return !c.boiled && totalLiquid(c) > 0.0001;
}

/** Ports Cauldron.BeginBoiling. */
export function boil(c: CauldronContents): CauldronContents {
  if (!canBoil(c)) {
    return cloneCauldron(c);
  }
  return { ...cloneCauldron(c), boiled: true };
}

/** Ports MortarStation's same-type PETALS_PER_BATCH crushing rule. */
export function crush(petals: readonly PetalType[]): { dust: string; type: PetalType } | null {
  if (petals.length !== PETALS_PER_BATCH) {
    return null;
  }
  const type = petals[0];
  if (type === undefined || !petals.every((petal) => petal === type)) {
    return null;
  }
  return { dust: dustId(type), type };
}

/** Ports PotionRecipeBook.Matches. */
export function matches(recipe: Recipe, c: CauldronContents): boolean {
  if (recipe.requiresBoiled !== c.boiled) {
    return false;
  }
  for (const liquid of LIQUIDS) {
    const expected = recipe.liquids[liquid] ?? 0;
    const actual = c.liquids[liquid] ?? 0;
    if (!approximately(actual, expected)) {
      return false;
    }
  }
  const expectedIngredients: Record<string, number> = { ...recipe.ingredients };
  for (const [id, count] of Object.entries(c.ingredients)) {
    if (count <= 0) {
      continue;
    }
    if (expectedIngredients[id] !== count) {
      return false;
    }
    delete expectedIngredients[id];
  }
  return Object.keys(expectedIngredients).length === 0;
}

/** Ports PotionRecipeBook.TryGetMatchingRecipe. */
export function findRecipe(recipes: readonly Recipe[], c: CauldronContents): Recipe | null {
  for (const recipe of recipes) {
    if (matches(recipe, c)) {
      return recipe;
    }
  }
  return null;
}

/** Ports PotionRecipeBook.Readable. */
export function describeIngredient(id: string): string {
  const petal = parsePetalId(id);
  if (petal !== null) {
    return `${petal.state} ${splitWords(petal.type)} petal`;
  }
  if (id.startsWith("essence_")) {
    return `${splitWords(id.slice("essence_".length))} essence`;
  }
  const withoutPrefix = id.startsWith("ingredient:") ? id.slice("ingredient:".length) : id;
  return splitWords(withoutPrefix);
}

/** Ports the producible-ingredient constraint implied by Petal, MortarStation, and Cauldron.TryAddEssence. */
export function isReachable(recipe: Recipe): boolean {
  return Object.keys(recipe.ingredients).every((id) => isReachableIngredient(id));
}

function cloneCauldron(c: CauldronContents): CauldronContents {
  return {
    boiled: c.boiled,
    liquids: { ...c.liquids },
    ingredients: { ...c.ingredients },
  };
}

function parsePetalId(id: string): { type: PetalType; state: PetalState } | null {
  for (const type of PETAL_TYPES) {
    for (const state of PETAL_STATES) {
      if (id === petalId(type, state)) {
        return { type, state };
      }
    }
  }
  return null;
}

function splitWords(value: string): string {
  return value.replace(/[:_-]/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
}

function isReachableIngredient(id: string): boolean {
  if (parsePetalId(id) !== null) {
    return true;
  }
  if (Object.values(DUST_IDS).includes(id)) {
    return true;
  }
  return id === "essence_honey" || id === "essence_milk";
}
