import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/useInView";
import { usePageVisible } from "@/hooks/usePageVisible";
import { useReducedMotion } from "@/hooks/useReducedMotion";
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
  PETALS_PER_BATCH,
  totalLiquid,
} from "./brew";
import { closestRecipe } from "./diagnose";
import { LiquidRenderer } from "./LiquidRenderer";
import { recipes } from "./recipes";
import type { ShowcaseProps } from "@/components/showcase/registry";
import { LIQUIDS, PETAL_TYPES, type CauldronContents, type Liquid, type PetalState, type PetalType } from "./types";

/** Original durations (seconds) in the game, and how much faster this showcase runs them. */
const GAME_SECONDS = { dry: 10, cook: 10, boil: 8 } as const;
const SPEED_UP = 5;
const POUR_STEP = 0.25;
/** Health potion liquid colour from its material (0.764, 0, 0.023); other potions share a generic material. */
const HEALTH_COLOUR: [number, number, number] = [195, 0, 6];

const PETAL_NAMES: Record<PetalType, string> = { Rose: "Rose", PinkDaisy: "Pink daisy", WhiteDaisy: "White daisy" };
const PETAL_SWATCH: Record<PetalType, string> = { Rose: "bg-[#c2334a]", PinkDaisy: "bg-[#e79bc0]", WhiteDaisy: "bg-[#e9ebe6]" };

/** Something on the workbench: a petal (with its preparation state) or a dust. */
type BenchItem =
  | { uid: number; kind: "petal"; type: PetalType; state: PetalState; busy?: { label: string; until: number; start: number } }
  | { uid: number; kind: "dust"; type: PetalType; id: string };

let nextUid = 1;

/**
 * Browser brewing station for Potion Shop. Every rule comes from the game's
 * code: recipes are extracted from PotionRecipeBook.asset, matching is a port of
 * PotionRecipeBook.Matches (brew.ts), the mortar needs 3 petals of one type
 * (MortarStation) and each liquid is capped at 1 (Cauldron.maxLiquidAmount).
 */
export default function PotionShowcase({ variant = "page" }: ShowcaseProps) {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const { ref: viewRef, inView } = useInView<HTMLDivElement>({ rootMargin: "100px" });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<LiquidRenderer | null>(null);

  const [cauldron, setCauldron] = useState<CauldronContents>(emptyCauldron);
  const [bench, setBench] = useState<BenchItem[]>([]);
  const [boilEnd, setBoilEnd] = useState<number | null>(null);
  const boilEndRef = useRef(boilEnd);
  boilEndRef.current = boilEnd;
  const [now, setNow] = useState(() => performance.now());
  const [result, setResult] = useState<{ name: string; ok: boolean; detail: string } | null>(null);
  const [brewed, setBrewed] = useState<Set<string>>(() => new Set());

  // Renderer lifecycle: create once, resize with the layout, pause off-screen or in a hidden tab.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const instance = new LiquidRenderer(canvas, { reducedMotion: reduced });
    renderer.current = instance;
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      instance.destroy();
      renderer.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    renderer.current?.setRunning(inView && visible);
  }, [inView, visible, reduced]);

  useEffect(() => {
    renderer.current?.setMix(cauldron.liquids);
  }, [cauldron.liquids, reduced]);

  useEffect(() => {
    renderer.current?.setBoiling(boilEnd !== null || cauldron.boiled);
  }, [boilEnd, cauldron.boiled, reduced]);

  // One clock drives every timer (drying, cooking, boiling) while any is running.
  const timersRunning = boilEnd !== null || bench.some((item) => item.kind === "petal" && item.busy);
  useEffect(() => {
    if (!timersRunning) return;
    const timer = window.setInterval(() => {
      const time = performance.now();
      setNow(time);
      setBench((items) =>
        items.map((item) =>
          item.kind === "petal" && item.busy && item.busy.until <= time
            ? { ...item, state: item.busy.label === "drying" ? "Dried" : "Cooked", busy: undefined }
            : item,
        ),
      );
      if (boilEndRef.current !== null && boilEndRef.current <= time) {
        boilEndRef.current = null;
        setBoilEnd(null);
        setCauldron((c) => boil(c));
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [timersRunning]);

  const splash = (strength = 1) => renderer.current?.splash(0.35 + Math.random() * 0.3, strength);

  // After a brew the cauldron empties into a bottle 1.6 s later. Any action before then finishes the
  // bottling first, so the timer can never wipe a batch the visitor has already started.
  const bottling = useRef(0);
  const finishBottling = (): boolean => {
    if (!bottling.current) return false;
    window.clearTimeout(bottling.current);
    bottling.current = 0;
    renderer.current?.setPotionColour(null);
    return true;
  };
  useEffect(() => () => window.clearTimeout(bottling.current), []);
  const current = () => (finishBottling() ? emptyCauldron() : cauldron);

  const changeCauldron = (next: CauldronContents) => {
    setCauldron(next);
    setResult(null);
    renderer.current?.setPotionColour(null);
  };

  const pour = (liquid: Liquid) => {
    changeCauldron(addLiquid(current(), liquid, POUR_STEP));
    splash(0.6);
  };

  const pick = (type: PetalType) => setBench((items) => [...items, { uid: nextUid++, kind: "petal", type, state: "Fresh" }]);

  const process = (uid: number, label: "drying" | "cooking") => {
    const time = performance.now();
    setNow(time);
    const ms = (GAME_SECONDS[label === "drying" ? "dry" : "cook"] * 1000) / SPEED_UP;
    setBench((items) =>
      items.map((item) => (item.uid === uid && item.kind === "petal" ? { ...item, busy: { label, start: time, until: time + ms } } : item)),
    );
  };

  const addToCauldron = (item: BenchItem) => {
    const id = item.kind === "petal" ? petalId(item.type, item.state) : item.id;
    setBench((items) => items.filter((other) => other.uid !== item.uid));
    changeCauldron(addIngredient(current(), id));
    splash(1);
  };

  const grind = (type: PetalType) => {
    const petals = bench.filter((item) => item.kind === "petal" && item.type === type && !item.busy).slice(0, PETALS_PER_BATCH);
    const dust = crush(petals.map((p) => p.type));
    if (!dust) return;
    const used = new Set(petals.map((p) => p.uid));
    setBench((items) => [...items.filter((item) => !used.has(item.uid)), { uid: nextUid++, kind: "dust", type, id: dust.dust }]);
  };

  const startBoil = () => {
    if (finishBottling()) setCauldron(emptyCauldron());
    const time = performance.now();
    setNow(time);
    setBoilEnd(time + (GAME_SECONDS.boil * 1000) / SPEED_UP);
    setResult(null);
  };

  /** The staff strike: Cauldron.TryBrew → PotionRecipeBook.TryGetMatchingRecipe. A miss changes nothing. */
  const strike = () => {
    if (finishBottling()) {
      // The last potion is still being bottled: the cauldron is already empty.
      setCauldron(emptyCauldron());
      return;
    }
    const recipe = findRecipe(recipes, cauldron);
    if (recipe) {
      setResult({ name: recipe.name, ok: true, detail: "Brewed. The cauldron empties into a bottle." });
      setBrewed((set) => new Set(set).add(recipe.name));
      renderer.current?.setPotionColour(recipe.name === "Health" ? HEALTH_COLOUR : [233, 235, 230]);
      splash(1.4);
      bottling.current = window.setTimeout(
        () => {
          bottling.current = 0;
          setCauldron(emptyCauldron());
          renderer.current?.setPotionColour(null);
        },
        reduced ? 0 : 1600,
      );
      return;
    }
    const near = closestRecipe(recipes, cauldron, isReachable);
    setResult({
      name: "Nothing happens",
      ok: false,
      detail: near ? `No recipe matches exactly. Closest: ${near.recipe.name} (${near.differences.join(", ")}).` : "No recipe matches.",
    });
  };

  const reset = () => {
    finishBottling();
    setCauldron(emptyCauldron());
    setBench([]);
    setBoilEnd(null);
    setResult(null);
    renderer.current?.setPotionColour(null);
  };

  const boiling = boilEnd !== null;
  const boilProgress = boilEnd === null ? 0 : 1 - Math.max(0, boilEnd - now) / ((GAME_SECONDS.boil * 1000) / SPEED_UP);
  const contents = Object.entries(cauldron.ingredients).filter(([, count]) => count > 0);
  const essenceAdded = (id: string) => (cauldron.ingredients[id] ?? 0) > 0;

  return (
    <div ref={viewRef} className="grid gap-6 font-mono lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Cauldron */}
      <div className="min-w-0">
        <canvas
          ref={canvasRef}
          className="block aspect-[4/3] w-full border border-line/15 bg-ink"
          role="img"
          aria-label={`Cauldron: ${
            totalLiquid(cauldron) === 0
              ? "empty"
              : LIQUIDS.filter((l) => cauldron.liquids[l])
                  .map((l) => `${l.toLowerCase()} ${cauldron.liquids[l]}`)
                  .join(", ")
          }${cauldron.boiled ? ", boiled" : ""}`}
        />
        <dl className="mt-3 grid grid-cols-3 gap-px border border-line/15 bg-line/10 text-xs">
          {LIQUIDS.map((liquid) => (
            <div key={liquid} className="bg-ink px-3 py-2">
              <dt className="text-faint">{liquid.toLowerCase()}</dt>
              <dd className="text-fg">{(cauldron.liquids[liquid] ?? 0).toFixed(2)} / 1</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 min-h-[2.5rem] text-xs leading-relaxed text-muted">
          {contents.length === 0
            ? "No ingredients yet."
            : contents.map(([id, count]) => `${count} × ${describeIngredient(id)}`).join(" · ")}
          {cauldron.boiled && <span className="text-path"> · boiled</span>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="btn" onClick={startBoil} disabled={!canBoil(cauldron) || boiling}>
            {boiling ? `Boiling ${Math.round(boilProgress * 100)}%` : cauldron.boiled ? "Boiled" : "Boil"}
          </button>
          <button type="button" className="btn btn-primary" onClick={strike} disabled={boiling}>
            Strike with staff
          </button>
          <button type="button" className="btn" onClick={reset}>
            Empty
          </button>
        </div>
        <div
          className="mt-4 min-h-[4.5rem] border-l-2 pl-4 text-sm"
          aria-live="polite"
          style={{ borderColor: result?.ok ? "rgb(var(--signal))" : "rgb(var(--line) / 0.2)" }}
        >
          {result ? (
            <>
              <p className={result.ok ? "text-signal" : "text-fg"}>{result.ok ? `${result.name} potion` : result.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{result.detail}</p>
            </>
          ) : (
            <p className="text-xs leading-relaxed text-faint">Try Health: water 1, honey 1, two dried rose petals, then boil and strike.</p>
          )}
        </div>
      </div>

      {/* Stations */}
      <div className="min-w-0 space-y-5 text-sm">
        <section aria-labelledby="pour-h">
          <h4 id="pour-h" className="label mb-2">
            Tap & dispensers <span className="text-faint">+{POUR_STEP} per pour</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {LIQUIDS.map((liquid) => (
              <button
                key={liquid}
                type="button"
                className="btn"
                onClick={() => pour(liquid)}
                disabled={(cauldron.liquids[liquid] ?? 0) >= 1}
              >
                {liquid}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="essence-h">
          <h4 id="essence-h" className="label mb-2">
            Essence extractor <span className="text-faint">once each</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {(["Honey", "Milk"] as const).map((liquid) => {
              const id = liquid === "Honey" ? "essence_honey" : "essence_milk";
              return (
                <button
                  key={liquid}
                  type="button"
                  className="btn"
                  disabled={essenceAdded(id)}
                  onClick={() => {
                    const next = addEssence(cauldron, liquid);
                    if (next.added) {
                      changeCauldron(next.cauldron);
                      splash(0.8);
                    }
                  }}
                >
                  {liquid.toLowerCase()} essence
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="petal-h">
          <h4 id="petal-h" className="label mb-2">
            Petal basket
          </h4>
          <div className="flex flex-wrap gap-2">
            {PETAL_TYPES.map((type) => (
              <button key={type} type="button" className="btn" onClick={() => pick(type)} disabled={bench.length >= 12}>
                <span className={`h-2 w-2 ${PETAL_SWATCH[type]}`} aria-hidden /> {PETAL_NAMES[type]}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="bench-h">
          <h4 id="bench-h" className="label mb-2 flex flex-wrap justify-between gap-x-3">
            Workbench
            <span className="text-faint">
              dry & cook ×{SPEED_UP} speed ({GAME_SECONDS.dry}s in game)
            </span>
          </h4>
          {bench.length === 0 ? (
            <p className="border border-dashed border-line/15 px-3 py-4 text-xs text-faint">Pick petals from the basket.</p>
          ) : (
            <ul className="divide-y divide-line/10 border border-line/15">
              {bench.map((item) => (
                <li key={item.uid} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                  <span className={`h-2 w-2 shrink-0 ${PETAL_SWATCH[item.type]}`} aria-hidden />
                  <span className="mr-auto text-fg">
                    {item.kind === "petal"
                      ? `${item.state.toLowerCase()} ${PETAL_NAMES[item.type].toLowerCase()} petal`
                      : describeIngredient(item.id)}
                  </span>
                  {item.kind === "petal" && item.busy ? (
                    <span className="flex items-center gap-2 text-path">
                      {item.busy.label}
                      <span className="relative h-1 w-16 bg-line/10" aria-hidden>
                        <span
                          className="absolute inset-y-0 left-0 bg-path"
                          style={{ width: `${Math.min(100, ((now - item.busy.start) / (item.busy.until - item.busy.start)) * 100)}%` }}
                        />
                      </span>
                    </span>
                  ) : (
                    <>
                      {item.kind === "petal" && item.state === "Fresh" && (
                        <>
                          <button type="button" className="link text-muted" onClick={() => process(item.uid, "drying")}>
                            dry
                          </button>
                          <button type="button" className="link text-muted" onClick={() => process(item.uid, "cooking")}>
                            cook
                          </button>
                        </>
                      )}
                      <button type="button" className="link text-signal" onClick={() => addToCauldron(item)}>
                        to cauldron →
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {PETAL_TYPES.map((type) => {
              const ready = bench.filter((item) => item.kind === "petal" && item.type === type && !item.busy).length;
              return (
                <button key={type} type="button" className="btn" disabled={ready < PETALS_PER_BATCH} onClick={() => grind(type)}>
                  Grind {PETALS_PER_BATCH} {PETAL_NAMES[type].toLowerCase()} → dust
                </button>
              );
            })}
          </div>
        </section>

        {variant === "page" && (
          <section aria-labelledby="dex-h">
            <h4 id="dex-h" className="label mb-2 flex justify-between">
              Potiondex
              <span className="text-faint">
                {brewed.size} / {recipes.length} brewed
              </span>
            </h4>
            <ul className="flex flex-wrap gap-1">
              {recipes.map((recipe) => {
                const reachable = isReachable(recipe);
                const done = brewed.has(recipe.name);
                return (
                  <li
                    key={recipe.name}
                    className={`border px-1.5 py-0.5 text-[0.65rem] ${
                      done ? "border-signal text-signal" : reachable ? "border-line/30 text-fg" : "border-line/10 text-faint"
                    }`}
                    title={reachable ? "Brewable with ingredients the game already produces" : "Needs herbs the game doesn't produce yet"}
                  >
                    {recipe.name}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs leading-relaxed text-faint">
              Dimmed recipes need herbs (emberroot, moonflower…) that are in the recipe book but don't have a source in the game yet.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
