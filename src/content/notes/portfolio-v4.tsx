import { Link } from "react-router-dom";
import { CodeBlock } from "@/components/content/CodeBlock";
import { Callout } from "@/components/content/Figure";
import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "How v4 was built",
  date: "2026-12",
  summary: "Rebuilding this site around a real A* engine, with Claude Code as lead engineer, OpenAI Codex as a delegated programmer, and me reviewing both.",
  tags: ["React", "TypeScript", "Algorithms", "AI-assisted development"],
};

export default function Body() {
  return (
    <>
      <p>
        Version 4 is a ground-up rebuild of this site. The previous version (<a href="/siteHist/v3/">still running in the archive</a>) was my first
        React project. This one sets out to <em>show</em> how I program rather than list it. The loading screens, the hero graphic and the{" "}
        <Link to="/lab/pathfinding">pathfinding lab</Link> are all driven by one small, tested pathfinding engine.
      </p>

      <h2>One algorithm, used everywhere</h2>
      <p>
        My strongest algorithmic project is <Link to="/work/hierarchical-astar">hierarchical A* in Unity</Link>, so the site is built around a
        TypeScript port of it. The engine is generic: <code>astar()</code> takes start and goal keys, a neighbour function and a heuristic. The
        same function therefore searches a 2D grid in the loader and a 3D graph in the hero.
      </p>
      <CodeBlock
        language="ts"
        file="src/lib/pathfinding/astar.ts"
        href="https://github.com/jacobvillard/jacobvillard.github.io/blob/main/src/lib/pathfinding/astar.ts"
        code={`export interface AStarOptions<N> {
  start: N;
  goal: N;
  key: (node: N) => number | string;
  neighbors: (node: N) => Iterable<{ node: N; cost: number }>;
  heuristic: (node: N) => number;
  maxIterations?: number;
  onStep?: (event: AStarStepEvent<N>) => void;
}`}
        caption="The open set is a binary min-heap with lazy deletion, and ties on F are broken towards the lower H so searches head for the goal."
      />
      <ul>
        <li>
          <strong>The boot screen</strong> runs a real search on a seeded random map and animates the order in which nodes were actually opened and
          closed. It never waits for the animation: the site appears as soon as it's ready, even if the search is mid-way.
        </li>
        <li>
          <strong>The hero</strong> is a lattice of points in 3D space connected to their nearest neighbours. A* finds a route across it, and the
          rotation and perspective projection are hand-written on a 2D canvas, not done with a 3D library. It pauses when off-screen, and visitors
          who prefer reduced motion get a static frame.
        </li>
        <li>
          <strong>Loading states</strong> (notes, demos, terminal commands that call APIs) reuse the same loader. It shows progress only when real
          progress exists, and has timeout and retry paths.
        </li>
      </ul>

      <h2>Content as data</h2>
      <p>
        Projects, experience, skills, qualifications and the portfolio versions are typed TypeScript data. The homepage, the case studies and the
        terminal all read the same source, so <code>verhistory</code> in the terminal and the version timeline on the homepage can't drift apart.
        Credentials I'm still working towards are recorded, but hidden until they're complete.
      </p>

      <h2>A safer terminal</h2>
      <p>
        The v3 terminal built HTML strings and injected them with <code>dangerouslySetInnerHTML</code>. In v4, commands return structured segments
        (text, links, clickable commands) that React renders as elements, so nothing a command or a remote API returns is ever parsed as HTML.
        Commands are pure functions with unit tests. Network commands have timeouts, can be cancelled with Ctrl+C, and show the A* loader while
        they run.
      </p>

      <h2>Working with AI agents</h2>
      <p>
        I built v4 with Claude Code as the lead engineer: it planned the architecture, wrote most of the site and reviewed everything. OpenAI Codex
        acted as a delegated programmer on self-contained tasks with written acceptance criteria. I set the brief and the constraints, and
        reviewed the results.
      </p>
      <ul>
        <li>
          <strong>Kept after review:</strong> Codex wrote the pathfinding engine, the loader renderer and the inventory demo's placement logic. All
          of it passed the unit tests. The inventory demo also needed one type-safety fix before it compiled under strict mode.
        </li>
        <li>
          <strong>Rewritten:</strong> its first hero visualisation imitated a search by sorting nodes by distance rather than running A*. That broke
          the one rule the feature existed for, so it was replaced with a genuine search.
        </li>
        <li>
          <strong>Rejected:</strong> asked to migrate old blog posts, Codex couldn't read the files in its sandbox and wrote plausible paraphrases
          instead, with invented details. They were discarded and the posts migrated mechanically from the original source.
        </li>
      </ul>
      <Callout label="The lesson">
        AI output has to be verified the same way any contribution is: through tests, review and checking claims against the source. The useful
        skill isn't prompting. It's writing a clear brief, then reviewing the result critically. That's the same habit as testing someone
        else's release.
      </Callout>

      <h2>Keeping the history</h2>
      <p>
        Every previous version is still online. v3 was rebuilt with a base path so it runs from <code>/siteHist/v3/</code>, deep links included,
        alongside v1 and v2. You can launch any of them from the version timeline on the homepage, or by typing <code>verhistory</code> in the
        terminal.
      </p>

      <h2>Further reading</h2>
      <p>
        <a href="https://github.com/jacobvillard/jacobvillard.github.io" target="_blank" rel="noopener noreferrer">
          Source code on GitHub
        </a>
      </p>
    </>
  );
}
