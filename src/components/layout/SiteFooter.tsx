import { Link } from "react-router-dom";
import { profile } from "@/content/profile";
import { currentVersion } from "@/content/versions";
import { terminalController } from "@/features/terminal/controller";

export function SiteFooter() {
  return (
    <footer className="border-t hairline">
      <div className="container grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-lg text-fg">{profile.name}</p>
          <p className="mt-1 text-sm text-muted">
            {profile.role} · {profile.focus} · {profile.location}
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-2 font-mono text-[0.78rem] md:col-span-4">
          <Link className="text-muted hover:text-fg" to="/#work">Work</Link>
          <Link className="text-muted hover:text-fg" to="/work/archive">Archive</Link>
          <Link className="text-muted hover:text-fg" to="/lab/pathfinding">Pathfinding lab</Link>
          <Link className="text-muted hover:text-fg" to="/notes/portfolio-v4">How v4 was built</Link>
          <a className="text-muted hover:text-fg" href={profile.links.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <a className="text-muted hover:text-fg" href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
        </nav>
        <div className="flex flex-col items-start gap-2 font-mono text-[0.72rem] text-faint md:col-span-3 md:items-end">
          <button type="button" className="hover:text-fg" onClick={() => terminalController.open("siteinfo")}>
            <span className="text-signal">$</span> siteinfo
          </button>
          <span>
            v{currentVersion.version} · <a className="hover:text-fg" href={profile.links.repo} target="_blank" rel="noopener noreferrer">source ↗</a>
          </span>
          <span>© {new Date().getFullYear()} {profile.name}</span>
        </div>
      </div>
    </footer>
  );
}
