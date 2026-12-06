/**
 * Schematic of Potion Shop's ingredient → potion pipeline, drawn from the
 * project's gameplay documentation (Docs/Gameplay.md). Used in place of
 * footage until a capture of the in-progress game is available.
 */
const columns = [
  { title: "SUPPLY", nodes: ["Regen cupboard", "Plant petals", "Honey / milk jars"] },
  { title: "PROCESS", nodes: ["Drying box", "Oven + skill check", "Mortar station", "Essence extractor"] },
  { title: "BREW", nodes: ["Cauldron deposit", "Base liquid", "Tripod boil"] },
  { title: "RESOLVE", nodes: ["Staff → recipe book", "Potion", "Potiondex"] },
];

const W = 640;
const H = 360;
const colX = (i: number) => 28 + i * 152;
const rowY = (count: number, j: number) => 92 + j * 52 + (4 - count) * 26;

export function PotionPipelineDiagram() {
  // Highlighted route: petals → mortar → cauldron → boil → staff → potion → Potiondex.
  const route: [number, number][] = [[0, 1], [1, 2], [2, 0], [2, 2], [3, 0], [3, 1], [3, 2]];
  const centre = ([c, n]: [number, number]) => ({ x: colX(c) + 64, y: rowY(columns[c].nodes.length, n) + 13 });
  const points = route.map(centre);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <pattern id="pp-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="rgb(var(--line) / 0.04)" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#pp-grid)" />
      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(" ")}
        fill="none"
        stroke="rgb(var(--path) / 0.7)"
        strokeWidth="1.25"
        strokeDasharray="3 3"
      />
      {columns.map((col, c) => (
        <g key={col.title}>
          <text x={colX(c)} y={52} fill="rgb(var(--muted))" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.5">
            {`0${c + 1} ${col.title}`}
          </text>
          {col.nodes.map((label, n) => {
            const onRoute = route.some(([rc, rn]) => rc === c && rn === n);
            const y = rowY(col.nodes.length, n);
            return (
              <g key={label}>
                <rect
                  x={colX(c)}
                  y={y}
                  width="128"
                  height="26"
                  fill="rgb(var(--ink))"
                  stroke={onRoute ? "rgb(var(--path) / 0.8)" : "rgb(var(--line) / 0.18)"}
                />
                <text x={colX(c) + 8} y={y + 17} fill={onRoute ? "rgb(var(--fg))" : "rgb(var(--muted))"} fontFamily="JetBrains Mono, monospace" fontSize="10">
                  {label}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      <text x={28} y={H - 22} fill="rgb(var(--faint))" fontFamily="JetBrains Mono, monospace" fontSize="9">
        e.g. 3 rose petals → mortar → Rose Dust → cauldron → boil → staff → potion
      </text>
    </svg>
  );
}
