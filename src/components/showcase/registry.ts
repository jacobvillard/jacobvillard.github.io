import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { ShowcaseId } from "@/content/types";

/** "card": the homepage project card (shorter); "page": the case-study hero (everything). */
export type ShowcaseVariant = "card" | "page";
export interface ShowcaseProps {
  variant?: ShowcaseVariant;
}

/**
 * Lazy showcase components, shared by the case-study hero and the homepage cards.
 * Each one is its own chunk, fetched only when a page or card needs it.
 */
export const showcaseComponents: Record<ShowcaseId, LazyExoticComponent<ComponentType<ShowcaseProps>>> = {
  astar: lazy(() => import("./AstarShowcase")),
  inventory: lazy(() => import("@/features/inventory/InventoryDemo")),
  potion: lazy(() => import("@/features/potion/PotionShowcase")),
};
