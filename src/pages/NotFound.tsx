import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { generateScenario } from "@/lib/pathfinding";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

/** 404: a grid where A* genuinely finds no route to the goal. */
export default function NotFound() {
  const { pathname } = useLocation();
  useDocumentTitle("Not found");

  // Wall off the goal of a real scenario, then show the failed search.
  const cells = useMemo(() => {
    const { grid, start, goal } = generateScenario({ width: 24, height: 9, seed: 404 });
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = goal.x + dx;
      const y = goal.y + dy;
      if (grid.inBounds(x, y)) grid.setWall(x, y, true);
    }
    return { grid, start, goal };
  }, []);

  useEffect(() => {
    console.info(`[404] No route to ${pathname}`);
  }, [pathname]);

  return (
    <section className="container grid min-h-[80vh] content-center gap-10 pt-[var(--header-h)]">
      <svg viewBox="0 0 240 90" className="w-full max-w-xl" aria-hidden>
        {Array.from({ length: cells.grid.width * cells.grid.height }, (_, i) => {
          const x = i % cells.grid.width;
          const y = Math.floor(i / cells.grid.width);
          const isStart = x === cells.start.x && y === cells.start.y;
          const isGoal = x === cells.goal.x && y === cells.goal.y;
          const fill = isStart
            ? "rgb(var(--fg))"
            : isGoal
              ? "rgb(var(--danger))"
              : cells.grid.isWalkable(x, y)
                ? "rgb(var(--line) / 0.05)"
                : "rgb(var(--line) / 0.3)";
          return <rect key={i} x={x * 10} y={y * 10} width="8.5" height="8.5" fill={fill} />;
        })}
      </svg>
      <div>
        <p className="label text-danger">404 · open set exhausted</p>
        <h1 className="mt-4 text-display-lg">No path to this page.</h1>
        <p className="mt-4 max-w-[48ch] text-muted">
          A* searched every reachable node and <code className="text-fg">{pathname}</code> isn't connected to anything.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/" className="btn btn-primary">Back to home <span className="arrow">→</span></Link>
          <Link to="/work/archive" className="btn">Browse all work</Link>
        </div>
      </div>
    </section>
  );
}
