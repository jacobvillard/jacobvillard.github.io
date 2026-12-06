import { PathfindingLab } from "@/features/lab/PathfindingLab";
import type { ShowcaseProps } from "./registry";

/**
 * The pathfinding lab configured like the original Unity project: 10 × 10
 * clusters (GridCreator.clusterSize). The grid is smaller than the original
 * 100 × 100 so the clusters stay readable on screen.
 */
export default function AstarShowcase({ variant = "page" }: ShowcaseProps) {
  const narrow = variant === "card" ? { w: 20, h: 14 } : { w: 20, h: 20 };
  return <PathfindingLab clusterSize={10} size={{ wide: { w: 40, h: 20 }, narrow }} compact />;
}
