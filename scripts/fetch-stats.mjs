// Writes src/content/generated/stats.json: a dated snapshot of public project
// statistics, so the site never calls these APIs at runtime.
//
//   node scripts/fetch-stats.mjs
//
// Sources (both public, no authentication):
// - Fallen Vestige's YouTrack (fygp.youtrack.cloud, guest-readable): issue and sprint counts.
//   Only team totals and the owner's own figures are kept; no other person is named or counted.
// - GitHub REST API: public repositories, language bytes and the owner's commit counts.
//   Set GITHUB_TOKEN to avoid the 60 requests/hour anonymous limit.
import { mkdirSync, writeFileSync } from "node:fs";

const YOUTRACK = "https://fygp.youtrack.cloud/api";
const YOUTRACK_LOGIN = "jacobvillard";
const GITHUB_USER = "jacobvillard";
const OUT = "src/content/generated/stats.json";

async function json(url, headers = {}) {
  const response = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "portfolio-stats-script", ...headers } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.json();
}

async function youtrack() {
  const fields = "created,resolved,reporter(login),customFields(name,value(login,name))";
  const issues = [];
  for (let skip = 0; ; skip += 200) {
    const page = await json(`${YOUTRACK}/issues?fields=${fields}&$top=200&$skip=${skip}`);
    issues.push(...page);
    if (page.length < 200) break;
  }
  const assignees = (issue) => {
    const field = issue.customFields.find((f) => f.name === "Assignee");
    const value = field?.value;
    return (Array.isArray(value) ? value : value ? [value] : []).map((user) => user.login);
  };
  const resolved = issues.filter((i) => i.resolved);
  const agiles = await json(`${YOUTRACK}/agiles?fields=sprints(start,finish)`);
  const sprints = agiles.flatMap((a) => a.sprints).filter((s) => s.start && s.finish);
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);

  return {
    issues: issues.length,
    resolved: resolved.length,
    reportedByMe: issues.filter((i) => i.reporter?.login === YOUTRACK_LOGIN).length,
    assignedToMe: issues.filter((i) => assignees(i).includes(YOUTRACK_LOGIN)).length,
    resolvedAssignedToMe: resolved.filter((i) => assignees(i).includes(YOUTRACK_LOGIN)).length,
    sprints: sprints.length,
    first: day(Math.min(...issues.map((i) => i.created))),
    last: day(Math.max(...issues.map((i) => i.resolved ?? i.created))),
  };
}

async function github() {
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const user = await json(`https://api.github.com/users/${GITHUB_USER}`, headers);
  const repos = await json(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner`, headers);
  const own = repos.filter((r) => !r.fork);

  const languages = {};
  let commits = 0;
  for (const repo of own) {
    const bytes = await json(repo.languages_url, headers);
    for (const [language, count] of Object.entries(bytes)) languages[language] = (languages[language] ?? 0) + count;
    // /contributors returns 204 (no body) for an empty repository.
    const response = await fetch(`${repo.url}/contributors?per_page=100`, {
      headers: { "User-Agent": "portfolio-stats-script", ...headers },
    });
    if (response.status === 200) {
      const me = (await response.json()).find((c) => c.login?.toLowerCase() === GITHUB_USER);
      commits += me?.contributions ?? 0;
    }
  }

  const total = Object.values(languages).reduce((a, b) => a + b, 0);
  const top = Object.entries(languages)
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({ name, share: Math.round((bytes / total) * 1000) / 10 }));
  const languageShares = [
    ...top.slice(0, 5),
    { name: "Other", share: Math.round(top.slice(5).reduce((a, l) => a + l.share, 0) * 10) / 10 },
  ].filter((l) => l.share > 0);

  return {
    publicRepos: user.public_repos,
    ownRepos: own.length,
    commits,
    languages: languageShares,
    since: user.created_at.slice(0, 10),
  };
}

const stats = { fetchedAt: new Date().toISOString().slice(0, 10), youtrack: await youtrack(), github: await github() };
mkdirSync("src/content/generated", { recursive: true });
writeFileSync(OUT, JSON.stringify(stats, null, 2) + "\n");
console.log(JSON.stringify(stats, null, 2));
