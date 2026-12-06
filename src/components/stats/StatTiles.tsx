export interface StatTile {
  value: string;
  label: string;
  /** Optional second line, e.g. a share of the total. */
  note?: string;
}

/** A row of headline numbers. Values use the text ink; the hairline grid carries the structure. */
export function StatTiles({ tiles, caption, className = "my-10" }: { tiles: StatTile[]; caption: string; className?: string }) {
  return (
    <figure className={`not-prose ${className}`}>
      <dl className="grid grid-cols-2 gap-px border bg-line/10 hairline md:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="bg-ink p-5">
            <dt className="label">{tile.label}</dt>
            <dd className="mt-3 font-mono text-3xl tabular-nums text-fg">{tile.value}</dd>
            {tile.note && <dd className="mt-1 text-xs text-muted">{tile.note}</dd>}
          </div>
        ))}
      </dl>
      <figcaption className="mt-3 font-mono text-[0.72rem] text-faint">{caption}</figcaption>
    </figure>
  );
}
