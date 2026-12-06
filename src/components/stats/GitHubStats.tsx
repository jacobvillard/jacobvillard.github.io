import { formatDay, stats } from "@/content/stats";

/**
 * GitHub at a glance: totals plus a ranked language share. One hue, bar length
 * carries the value and every bar is labelled, so no legend or palette is needed.
 */
export function GitHubStats() {
  const g = stats.github;
  const max = Math.max(...g.languages.map((l) => l.share));
  return (
    <figure className="grid gap-8 border p-6 hairline md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:p-8">
      <div>
        <p className="label">GitHub</p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <dt className="text-xs text-muted">public repositories</dt>
            <dd className="mt-1 font-mono text-3xl tabular-nums text-fg">{g.publicRepos}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">commits to my own repos</dt>
            <dd className="mt-1 font-mono text-3xl tabular-nums text-fg">{g.commits}</dd>
          </div>
        </dl>
        <a
          href="https://github.com/jacobvillard"
          target="_blank"
          rel="noopener noreferrer"
          className="link mt-6 inline-block font-mono text-[0.78rem]"
        >
          github.com/jacobvillard ↗
        </a>
      </div>
      <div>
        <p className="label mb-4">Languages by code size</p>
        <ul className="space-y-2.5" aria-label="Share of code by language across my own public repositories">
          {g.languages.map((language) => (
            <li
              key={language.name}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm"
              title={`${language.name}: ${language.share}%`}
            >
              <span className="text-muted">{language.name}</span>
              <span className="h-2 bg-line/[0.06]" aria-hidden>
                <span className="block h-full rounded-r-[2px] bg-signal/80" style={{ width: `${(language.share / max) * 100}%` }} />
              </span>
              <span className="text-right font-mono tabular-nums text-fg">{language.share}%</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="font-mono text-[0.72rem] text-faint md:col-span-2">
        {g.ownRepos} non-fork repositories, via the GitHub API · snapshot {formatDay(stats.fetchedAt)}
      </figcaption>
    </figure>
  );
}
