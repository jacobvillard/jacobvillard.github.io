import { Link } from "react-router-dom";
import { PathfindingLab as Lab } from "@/features/lab/PathfindingLab";
import { Reveal } from "@/components/motion/Reveal";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { profile } from "@/content/profile";

export default function PathfindingLabPage() {
  useDocumentTitle("Pathfinding lab");
  return (
    <section className="container pb-24 pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
      <Link to="/work/hierarchical-astar" className="label hover:text-fg">← Hierarchical A* case study</Link>
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="label"><span className="text-signal">Lab</span> / Browser adaptation in TypeScript</p>
          <h1 className="mt-5 text-display-lg">
            <Reveal as="span" variant="mask" className="block">Pathfinding lab</Reveal>
          </h1>
          <Reveal as="p" index={1} className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted">
            Draw walls, move the endpoints and compare flat A* with hierarchical A* on the same map. This is the engine that drives
            every loading animation on this site.
          </Reveal>
        </div>
        <Reveal index={2} className="self-end text-sm leading-relaxed text-muted lg:col-span-4">
          <p>
            Not the original Unity code: this is a TypeScript re-implementation written for the web, with a binary-heap open set and unit tests. The
            original C# project is{" "}
            <a className="link" href="https://github.com/jacobvillard/Astar" target="_blank" rel="noopener noreferrer">on GitHub ↗</a>, and the engine's
            source is{" "}
            <a className="link" href={`${profile.links.repo}/tree/main/src/lib/pathfinding`} target="_blank" rel="noopener noreferrer">here ↗</a>.
          </p>
        </Reveal>
      </div>

      <Reveal variant="fade" index={3} className="mt-12">
        <Lab />
      </Reveal>

      <div className="prose-v4 mt-20">
        <h2>What you're looking at</h2>
        <ul>
          <li><strong>A*</strong> expands the open node with the lowest <code>F = G + H</code>, where G is the steps taken so far and H the Manhattan distance to the goal. Green cells are expanded nodes, in the exact order the algorithm closed them.</li>
          <li><strong>Hierarchical A*</strong> divides the grid into 8×8 clusters and connects neighbouring clusters through <em>entrances</em> (green dots) on their shared borders. Routes between entrances are precomputed, so a query searches a small abstract graph and then stitches together stored paths.</li>
          <li>The numbers show the trade-off honestly. Each hierarchical query pays a fixed cost to connect the start and goal to the entrances of their clusters, so on a small map like this one flat A* often expands fewer nodes. The hierarchy pays off as maps and routes grow: the abstract search stays small while flat A* explores more and more of the grid. Its paths can also be a few steps longer than optimal, because they must pass through entrance cells.</li>
        </ul>
      </div>
    </section>
  );
}
