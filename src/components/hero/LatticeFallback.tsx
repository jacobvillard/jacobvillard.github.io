import { useMemo } from "react";
import { createLatticeGraph, searchLattice } from "./lattice/graph";
import { project, rotateYawPitch, vec3 } from "./lattice/math3d";

/**
 * Static SVG rendition of the lattice: shown while the canvas chunk loads,
 * when Canvas 2D is unavailable, or as the reduced-data fallback.
 * Uses the same graph + projection code, frozen at one angle.
 */
export function LatticeFallback({ className = "" }: { className?: string }) {
  const { points, edges, route } = useMemo(() => {
    const graph = createLatticeGraph(7, 48);
    const rotated = vec3();
    const screen = { x: 0, y: 0 };
    const points = graph.nodes.map((node) => {
      rotateYawPitch(node, 0.4, -0.2, rotated);
      project(rotated, 4.2, 50, 50, 40, screen);
      return { x: screen.x, y: screen.y, near: (rotated.z + 1) / 2 };
    });
    const search = searchLattice(graph, 0, graph.nodes.length - 1);
    const route = (search.path ?? []).map((id) => `${points[id].x.toFixed(2)},${points[id].y.toFixed(2)}`).join(" ");
    return { points, edges: graph.edges, route };
  }, []);

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={className}>
      {edges.map((e, i) => (
        <line key={i} x1={points[e.a].x} y1={points[e.a].y} x2={points[e.b].x} y2={points[e.b].y} stroke="rgb(var(--line) / 0.1)" strokeWidth="0.15" />
      ))}
      <polyline points={route} fill="none" stroke="rgb(var(--path) / 0.8)" strokeWidth="0.3" />
      {points.map((p, i) => (
        <rect key={i} x={p.x - 0.35} y={p.y - 0.35} width="0.7" height="0.7" fill={`rgb(var(--fg) / ${0.2 + p.near * 0.45})`} />
      ))}
    </svg>
  );
}
