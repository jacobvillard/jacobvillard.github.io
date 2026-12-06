import { profile } from "@/content/profile";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import { completedCredentials, education } from "@/content/education";
import { currentVersion, versions } from "@/content/versions";
import { articles } from "@/content/articles";
import { formatDay, percent, stats } from "@/content/stats";
import { withTimeout, TimeoutError } from "@/components/loader/useAsyncWithTimeout";
import { own } from "@/lib/own";
import type { CommandContext, CommandDefinition, CommandGroup, CommandResult, Line, Segment, Tone } from "./types";

/**
 * The terminal's command registry. Everything here is pure data in, data out:
 * commands return structured lines and an optional action (navigate, open a
 * URL, change theme) that the UI performs. Nothing is ever evaluated or run.
 */

export const MAX_INPUT_LENGTH = 200;
const FETCH_TIMEOUT_MS = 8000;
export const SECTIONS = ["work", "experience", "skills", "education", "writing", "versions", "contact"] as const;

// ---- Small builders that keep command bodies readable ----------------------
const t = (text: string, tone?: Tone): Segment => ({ kind: "text", text, tone });
const link = (text: string, href: string, external = /^https?:|^mailto:/.test(href)): Segment => ({ kind: "link", text, href, external });
const cmd = (text: string, command = text): Segment => ({ kind: "command", text, command });
const line = (...segments: Segment[]): Line => segments;
const blank: Line = [];
const result = (lines: Line[], action?: CommandResult["action"]): CommandResult => ({ lines, action });
const heading = (text: string): Line => line(t(text, "signal"));
const pad = (text: string, width: number) => text.padEnd(width, " ");

export const THEMES: Record<string, string> = {
  signal: "93 242 162",
  amber: "242 184 75",
  cyan: "110 220 240",
};

// ---- Command definitions -----------------------------------------------------
const definitions: CommandDefinition[] = [
  {
    name: "help",
    summary: "List commands, or explain one",
    usage: "help [command]",
    group: "Site",
    run: ([name]) => {
      if (name) {
        const def = findCommand(name);
        if (!def) return result([line(t(`No such command: ${name}`, "danger"))]);
        return result([
          line(t(def.name, "signal"), t(` — ${def.summary}`)),
          line(t("usage: ", "muted"), t(def.usage ?? def.name)),
          ...(def.aliases?.length ? [line(t("aliases: ", "muted"), t(def.aliases.join(", ")))] : []),
        ]);
      }
      const groups: CommandGroup[] = ["Navigate", "Work", "About", "Site", "Fun"];
      const lines: Line[] = [];
      for (const group of groups) {
        lines.push(heading(group));
        for (const def of definitions.filter((d) => d.group === group && !d.hidden)) {
          lines.push(line(t("  "), cmd(pad(def.name, 12), def.name), t(def.summary, "muted")));
        }
      }
      lines.push(blank, line(t("Tab completes · ↑↓ history · Ctrl+L clears · Esc closes", "muted")));
      return result(lines);
    },
  },
  {
    name: "about",
    summary: "Who I am, in four lines",
    group: "About",
    run: () =>
      result([
        line(t(profile.name, "signal"), t(` — ${profile.role} (${profile.focus})`)),
        line(t(`${profile.currentPosition.title} at ${profile.currentPosition.company} since ${profile.currentPosition.since}.`)),
        line(t(profile.degree)),
        line(t(profile.intro, "muted")),
      ]),
  },
  {
    name: "whoami",
    summary: "What your browser says about you",
    group: "About",
    run: (_args, { env }) =>
      result([
        heading("visitor"),
        line(t("  platform   ", "muted"), t(env.platform)),
        line(t("  language   ", "muted"), t(env.language)),
        line(t("  timezone   ", "muted"), t(env.timezone)),
        line(t("  screen     ", "muted"), t(env.screen)),
        line(t("  network    ", "muted"), t(env.online ? "online" : "offline")),
        line(t("Nothing is stored or sent anywhere.", "muted")),
      ]),
  },
  {
    name: "contact",
    summary: "Email, GitHub, LinkedIn",
    group: "About",
    run: () =>
      result([
        line(t("email     ", "muted"), link(profile.email, `mailto:${profile.email}`)),
        line(t("github    ", "muted"), link(profile.links.github.replace("https://", ""), profile.links.github)),
        line(t("linkedin  ", "muted"), link(profile.links.linkedin.replace("https://", ""), profile.links.linkedin)),
        line(t("location  ", "muted"), t(profile.location)),
        line(t("or "), cmd("goto contact"), t(" for the contact form", "muted")),
      ]),
  },
  {
    name: "cv",
    aliases: ["resume"],
    summary: "Open my CV (web version, with a PDF download)",
    group: "About",
    run: () => result([line(t("→ /cv  "), t("PDF: ", "muted"), link("resume.pdf", profile.cvPath, true))], { type: "navigate", to: "/cv" }),
  },
  { name: "github", summary: "Open my GitHub", group: "About", run: () => openUrl("GitHub", profile.links.github) },
  { name: "linkedin", summary: "Open my LinkedIn", group: "About", run: () => openUrl("LinkedIn", profile.links.linkedin) },
  { name: "blog", summary: "Open my WordPress dev blog", group: "About", run: () => openUrl("blog", profile.links.blog) },
  {
    name: "experience",
    summary: "Where I've worked",
    group: "Work",
    run: () =>
      result(
        experience.flatMap((role) => [
          line(t(role.title, "signal"), t(` · ${role.company}`), t(`  ${role.period}`, "muted")),
          line(t(`  ${role.summary}`, "muted")),
        ]),
      ),
  },
  {
    name: "projects",
    aliases: ["ls"],
    summary: "Featured projects",
    group: "Work",
    run: () =>
      result([
        ...projects.map((p) => line(cmd(pad(p.slug, 20), `open ${p.slug}`), t(p.title), t(`  ${p.period}`, "muted"))),
        blank,
        line(t("Older work: "), cmd("open archive")),
      ]),
  },
  {
    name: "open",
    summary: "Open a project case study",
    usage: "open <project> | open archive",
    group: "Work",
    run: ([slug]) => {
      if (!slug) return result([line(t("usage: open <project>. Try "), cmd("projects"))]);
      if (slug === "archive") return result([line(t("→ /work/archive"))], { type: "navigate", to: "/work/archive" });
      const project = projects.find((p) => p.slug === slug.toLowerCase());
      if (!project) return result([line(t(`Unknown project "${slug}". Try `, "danger"), cmd("projects"))]);
      return result([line(t(`→ ${project.title}`))], { type: "navigate", to: `/work/${project.slug}` });
    },
  },
  {
    name: "skills",
    summary: "Skills, grouped",
    group: "Work",
    run: () => result(skills.map((g) => line(t(pad(g.name, 26), "signal"), t(g.items.map((i) => i.name).join(" · "))))),
  },
  {
    name: "education",
    summary: "Degree and qualifications",
    group: "Work",
    run: () =>
      result(
        education.map((q) =>
          line(t(q.title, q.primary ? "signal" : "default"), t(` — ${q.grade}`), t(q.period ? `  ${q.period}` : "", "muted")),
        ),
      ),
  },
  {
    name: "credentials",
    summary: "Certifications and achievements",
    group: "Work",
    run: () => result(completedCredentials.map((c) => line(t(c.title), t(`  ${c.issuer}, ${c.year}`, "muted")))),
  },
  {
    name: "writing",
    summary: "Articles and case studies",
    group: "Work",
    run: () => result(articles.map((a) => line(t(a.date.slice(0, 7) + "  ", "muted"), link(a.title, a.href)))),
  },
  {
    name: "goto",
    aliases: ["cd"],
    summary: "Jump to a homepage section",
    usage: `goto <${SECTIONS.join("|")}>`,
    group: "Navigate",
    run: ([section]) => {
      const target = (section ?? "").replace(/^[~/#.]+/, "").toLowerCase();
      if (!target || target === "home") return result([line(t("→ top"))], { type: "navigate", to: "/" });
      if (!(SECTIONS as readonly string[]).includes(target)) {
        return result([
          line(t(`No section "${section}". Sections: `, "danger"), ...SECTIONS.flatMap((s) => [cmd(s, `goto ${s}`), t(" ")])),
        ]);
      }
      return result([line(t(`→ #${target}`))], { type: "navigate", to: `/#${target}` });
    },
  },
  {
    name: "astar",
    aliases: ["run"],
    summary: "Open the interactive pathfinding lab",
    usage: "run astar",
    group: "Navigate",
    run: ([arg], _ctx) => {
      // `run astar` arrives as name "run" with arg "astar"; bare `astar` has no arg.
      if (arg && arg !== "astar") return result([line(t(`Nothing called "${arg}" to run. Try `, "danger"), cmd("run astar"))]);
      return result([line(t("Booting pathfinding lab…", "signal"))], { type: "navigate", to: "/lab/pathfinding" });
    },
  },
  {
    name: "verhistory",
    aliases: ["versions"],
    summary: "Every version of this portfolio",
    group: "Site",
    run: () =>
      result([
        ...[...versions]
          .reverse()
          .map((v) =>
            line(
              t(pad(`v${v.version}`, 9), v.current ? "path" : "signal"),
              t(pad(v.name, 24)),
              t(pad(v.period, 22), "muted"),
              v.current ? t("you are here", "path") : cmd(`launch`, v.command),
            ),
          ),
        blank,
        line(t("Or see the timeline: "), cmd("goto versions")),
      ]),
  },
  ...versions.map<CommandDefinition>((v) => ({
    name: v.command,
    aliases: v.version === "3.0.1" ? ["v3_0_0"] : undefined,
    summary: `Launch portfolio v${v.version}`,
    group: "Site",
    hidden: true,
    run: () =>
      v.current
        ? result([line(t(`v${v.version} — you are here.`, "path"))])
        : result([line(t(`Opening v${v.version} (${v.name}) in a new tab…`))], { type: "open-url", href: v.href }),
  })),
  {
    name: "status",
    summary: "Site and session status",
    group: "Site",
    run: (_args, { env }) => {
      const uptime = Math.round((env.now() - env.sessionStart) / 1000);
      return result([
        line(t("version         ", "muted"), t(`v${currentVersion.version}`, "path")),
        line(t("session uptime  ", "muted"), t(`${Math.floor(uptime / 60)}m ${uptime % 60}s`)),
        line(t("network         ", "muted"), t(env.online ? "online" : "offline", env.online ? "signal" : "danger")),
        line(t("reduced motion  ", "muted"), t(env.reducedMotion ? "on — animations simplified" : "off")),
        line(t("canvas          ", "muted"), t(env.canvas ? "available" : "unavailable — static fallbacks in use")),
        line(t("pathfinding     ", "muted"), t("ready", "signal")),
      ]);
    },
  },
  {
    name: "siteinfo",
    summary: "How this site is built",
    group: "Site",
    run: () =>
      result([
        line(t("stack    ", "muted"), t(currentVersion.stack.join(" · "))),
        line(t("hosting  ", "muted"), t("GitHub Pages")),
        line(t("source   ", "muted"), link(profile.links.repo.replace("https://", ""), profile.links.repo)),
        line(t("notes    ", "muted"), link("How v4 was built", "/notes/portfolio-v4")),
      ]),
  },
  {
    name: "stats",
    summary: "Project-management and GitHub numbers",
    group: "Site",
    run: () => {
      const y = stats.youtrack;
      const g = stats.github;
      const bar = (share: number) => "█".repeat(Math.max(1, Math.round(share / 4)));
      return result([
        line(t("fallen vestige · youtrack", "path")),
        line(t("  issues    ", "muted"), t(`${y.issues} logged, ${y.resolved} resolved over ${y.sprints} sprints`)),
        line(
          t("  mine      ", "muted"),
          t(
            `${y.reportedByMe} reported (${percent(y.reportedByMe, y.issues)}%), ${y.resolvedAssignedToMe} resolved (${percent(y.resolvedAssignedToMe, y.resolved)}%)`,
          ),
        ),
        line(t("  board     ", "muted"), link("fygp.youtrack.cloud", "https://fygp.youtrack.cloud/issues")),
        line(),
        line(t("github", "path")),
        line(t("  repos     ", "muted"), t(`${g.publicRepos} public, ${g.commits} commits to my own`)),
        ...g.languages.map((l) => line(t(`  ${l.name.padEnd(10)}`, "muted"), t(bar(l.share) + " ", "signal"), t(`${l.share}%`))),
        line(),
        line(t(`snapshot from ${formatDay(stats.fetchedAt)}`, "muted")),
      ]);
    },
  },
  {
    name: "commits",
    summary: "Latest commits to this site",
    group: "Site",
    async: true,
    run: async (_args, ctx) => {
      const data = await fetchJson<GitHubCommit[]>(
        "https://api.github.com/repos/jacobvillard/jacobvillard.github.io/commits?per_page=5",
        ctx,
      );
      if (!data.ok) return result([line(t(data.message, "danger"))]);
      if (!Array.isArray(data.value)) return result([line(t("Unexpected response from GitHub.", "danger"))]);
      return result(
        data.value.slice(0, 5).map((c) =>
          line(
            t(String(c.sha ?? "").slice(0, 7) + "  ", "path"),
            t(
              String(c.commit?.message ?? "")
                .split("\n")[0]
                .slice(0, 72),
            ),
            t(`  ${relativeTime(c.commit?.author?.date, ctx.env.now())}`, "muted"),
          ),
        ),
      );
    },
  },
  {
    name: "theme",
    summary: "Change the accent colour",
    usage: `theme <${Object.keys(THEMES).join("|")}|reset>`,
    group: "Site",
    run: ([name]) => {
      if (!name)
        return result([
          line(t("themes: "), ...Object.keys(THEMES).flatMap((k) => [cmd(k, `theme ${k}`), t(" ")]), cmd("reset", "theme reset")),
        ]);
      if (name === "reset") return result([line(t("Accent reset."))], { type: "theme", accent: null });
      const value = own(THEMES, name.toLowerCase());
      if (!value) return result([line(t(`Unknown theme "${name}".`, "danger"))]);
      return result([line(t(`Accent set to ${name}.`, "signal"))], { type: "theme", accent: name.toLowerCase() });
    },
  },
  {
    name: "joke",
    summary: "A programming joke",
    group: "Fun",
    async: true,
    run: async (_args, ctx) => {
      const data = await fetchJson<{ joke?: string }>("https://v2.jokeapi.dev/joke/Programming?type=single&safe-mode", ctx);
      if (!data.ok || typeof data.value?.joke !== "string") return result([line(t(data.ok ? "No joke today." : data.message, "danger"))]);
      return result(data.value.joke.split("\n").map((l) => line(t(l))));
    },
  },
  {
    name: "fox",
    summary: "A random fox photo",
    group: "Fun",
    async: true,
    run: async (_args, ctx) => {
      const data = await fetchJson<{ image?: string }>("https://randomfox.ca/floof/", ctx);
      const image = data.ok ? data.value?.image : undefined;
      if (typeof image !== "string" || !/^https:\/\/randomfox\.ca\//.test(image)) {
        return result([line(t(data.ok ? "The fox escaped." : data.message, "danger"))]);
      }
      return result([line(t("🦊 "), link("view fox", image, true))]);
    },
  },
  {
    name: "history",
    summary: "Commands you've run",
    group: "Site",
    run: (_args, { history }) =>
      result(
        history.length ? history.map((h, i) => line(t(pad(String(i + 1), 4), "muted"), cmd(h))) : [line(t("No history yet.", "muted"))],
      ),
  },
  {
    name: "date",
    summary: "Current date and time",
    group: "Site",
    run: (_args, { env }) => result([line(t(new Date(env.now()).toString()))]),
  },
  { name: "echo", summary: "Print text", usage: "echo <text>", group: "Fun", run: (args) => result([line(t(args.join(" ")))]) },
  { name: "clear", summary: "Clear the screen", group: "Site", run: () => result([], { type: "clear" }) },
  { name: "exit", summary: "Close the terminal", group: "Site", run: () => result([], { type: "close" }) },
  {
    name: "sudo",
    summary: "Nice try",
    group: "Fun",
    hidden: true,
    run: () => result([line(t("jv is not in the sudoers file. This incident will be reported to the A* police.", "danger"))]),
  },
];

// ---- Helpers -------------------------------------------------------------------
interface GitHubCommit {
  sha?: string;
  commit?: { message?: string; author?: { date?: string } };
}

function openUrl(label: string, href: string): CommandResult {
  return result([line(t(`Opening ${label}… `), link(href.replace("https://", ""), href, true))], { type: "open-url", href });
}

type FetchOutcome<T> = { ok: true; value: T } | { ok: false; message: string };

/** Fetch JSON with an 8s timeout, mapping every failure to a friendly message. */
async function fetchJson<T>(url: string, ctx: CommandContext): Promise<FetchOutcome<T>> {
  try {
    const response = await withTimeout(
      (signal) => ctx.fetch(url, { signal, headers: { Accept: "application/json" } }),
      FETCH_TIMEOUT_MS,
      ctx.signal,
    );
    if (response.status === 403 || response.status === 429)
      return { ok: false, message: "Rate limited by the API — try again in a few minutes." };
    if (!response.ok) return { ok: false, message: `Request failed (HTTP ${response.status}).` };
    return { ok: true, value: (await response.json()) as T };
  } catch (error) {
    if (error instanceof TimeoutError) return { ok: false, message: "Timed out after 8s — the API may be down." };
    if (ctx.signal.aborted) return { ok: false, message: "^C" };
    return { ok: false, message: "Network error — are you offline?" };
  }
}

export function relativeTime(iso: string | undefined, now: number): string {
  if (!iso) return "";
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  const units: [number, string][] = [
    [31536000, "y"],
    [2592000, "mo"],
    [86400, "d"],
    [3600, "h"],
    [60, "m"],
  ];
  for (const [size, label] of units) if (seconds >= size) return `${Math.floor(seconds / size)}${label} ago`;
  return "just now";
}

/** Levenshtein edit distance, used for "did you mean" suggestions. */
export function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = temp;
    }
  }
  return row[b.length];
}

// ---- Public API ----------------------------------------------------------------
export const commands: readonly CommandDefinition[] = definitions;

export function findCommand(name: string): CommandDefinition | undefined {
  const lower = name.toLowerCase();
  return definitions.find((d) => d.name === lower || d.aliases?.includes(lower));
}

/** Splits raw input into a lower-cased command name and its arguments. */
export function parseInput(raw: string): { name: string; args: string[] } {
  const parts = raw.slice(0, MAX_INPUT_LENGTH).trim().split(/\s+/).filter(Boolean);
  return { name: (parts[0] ?? "").toLowerCase(), args: parts.slice(1) };
}

/** Whether a raw input will hit the network (so the UI can show the loader). */
export function isAsyncInput(raw: string): boolean {
  return findCommand(parseInput(raw).name)?.async === true;
}

/** Runs a command line. Never throws: errors become danger-toned output. */
export async function executeCommand(raw: string, ctx: CommandContext): Promise<CommandResult> {
  const { name, args } = parseInput(raw);
  if (!name) return result([]);
  const def = findCommand(name);
  if (!def) {
    const names = definitions.flatMap((d) => [d.name, ...(d.aliases ?? [])]);
    const closest = names.map((n) => ({ n, d: editDistance(name, n) })).sort((a, b) => a.d - b.d)[0];
    return result([
      closest && closest.d <= 2
        ? line(t(`command not found: ${name}. Did you mean `, "danger"), cmd(closest.n), t("?", "danger"))
        : line(t(`command not found: ${name}. Type `, "danger"), cmd("help"), t(".", "danger")),
    ]);
  }
  try {
    return await def.run(args, ctx);
  } catch {
    return result([line(t(`${def.name}: something went wrong.`, "danger"))]);
  }
}

/** Autocomplete candidates for the first word (visible commands and aliases first). */
export function complete(prefix: string): string[] {
  const p = prefix.trim().toLowerCase();
  if (!p || p.includes(" ")) {
    // Second-word completion for commands with known arguments.
    const [head, partial = ""] = p.split(/\s+/);
    const options: Record<string, readonly string[]> = {
      goto: SECTIONS,
      cd: SECTIONS,
      open: [...projects.map((x) => x.slug), "archive"],
      theme: [...Object.keys(THEMES), "reset"],
      help: definitions.filter((d) => !d.hidden).map((d) => d.name),
      run: ["astar"],
    };
    return (own(options, head) ?? []).filter((o) => o.startsWith(partial)).map((o) => `${head} ${o}`);
  }
  return definitions
    .filter((d) => !d.hidden)
    .flatMap((d) => [d.name, ...(d.aliases ?? [])])
    .filter((n) => n.startsWith(p))
    .sort();
}
