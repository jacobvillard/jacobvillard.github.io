/** Returns a deterministic mulberry32 pseudo-random number generator. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns an integer in the half-open range `[min, maxExclusive)`. */
export function randomInt(rng: () => number, min: number, maxExclusive: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(maxExclusive) || maxExclusive <= min) throw new Error("Invalid random integer range.");
  return min + Math.floor(rng() * (maxExclusive - min));
}
