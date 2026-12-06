import { describe, expect, it, vi } from "vitest";
import { commands, complete, editDistance, executeCommand, parseInput, relativeTime } from "./commands";
import { credentials } from "@/content/education";
import { versions } from "@/content/versions";
import type { CommandContext, CommandResult } from "./types";

const ctx = (overrides: Partial<CommandContext> = {}): CommandContext => ({
  signal: new AbortController().signal,
  history: [],
  fetch: vi.fn(),
  env: {
    platform: "TestOS",
    language: "en-GB",
    timezone: "Europe/London",
    screen: "1920x1080",
    online: true,
    reducedMotion: false,
    canvas: true,
    sessionStart: 0,
    now: () => 90_000,
  },
  ...overrides,
});

const text = (r: CommandResult) => r.lines.map((l) => l.map((s) => s.text).join("")).join("\n");
const jsonResponse = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body }) as Response;

describe("parseInput", () => {
  it("trims, collapses whitespace and lower-cases only the command name", () => {
    expect(parseInput("  OPEN   Fallen-Vestige  ")).toEqual({ name: "open", args: ["Fallen-Vestige"] });
  });
  it("caps input length", () => {
    expect(parseInput("echo " + "x".repeat(500)).args[0].length).toBeLessThan(200);
  });
});

describe("executeCommand", () => {
  it("suggests the closest command for typos", async () => {
    const r = await executeCommand("skils", ctx());
    expect(text(r)).toContain("Did you mean");
    expect(r.lines[0].some((s) => s.kind === "command" && s.command === "skills")).toBe(true);
  });

  it("help lists every visible command", async () => {
    const out = text(await executeCommand("help", ctx()));
    for (const def of commands.filter((d) => !d.hidden)) expect(out).toContain(def.name);
  });

  it("credentials never shows planned credentials", async () => {
    const out = text(await executeCommand("credentials", ctx()));
    for (const c of credentials) {
      if (c.status === "planned") expect(out).not.toContain(c.title);
      else expect(out).toContain(c.title);
    }
  });

  it("verhistory lists every version and launch commands exist for each", async () => {
    const out = text(await executeCommand("verhistory", ctx()));
    for (const v of versions) {
      expect(out).toContain(`v${v.version}`);
      const launch = await executeCommand(v.command, ctx());
      if (v.current) expect(launch.action).toBeUndefined();
      else expect(launch.action).toEqual({ type: "open-url", href: v.href });
    }
    expect((await executeCommand("v3_0_0", ctx())).action).toEqual({ type: "open-url", href: "/siteHist/v3/" });
  });

  it("navigation commands return navigate actions", async () => {
    expect((await executeCommand("goto skills", ctx())).action).toEqual({ type: "navigate", to: "/#skills" });
    expect((await executeCommand("cd ~/contact", ctx())).action).toEqual({ type: "navigate", to: "/#contact" });
    expect((await executeCommand("open hierarchical-astar", ctx())).action).toEqual({ type: "navigate", to: "/work/hierarchical-astar" });
    expect((await executeCommand("run astar", ctx())).action).toEqual({ type: "navigate", to: "/lab/pathfinding" });
    expect((await executeCommand("goto nowhere", ctx())).action).toBeUndefined();
  });

  it("theme returns a theme action and rejects unknown names", async () => {
    expect((await executeCommand("theme amber", ctx())).action).toEqual({ type: "theme", accent: "amber" });
    expect((await executeCommand("theme reset", ctx())).action).toEqual({ type: "theme", accent: null });
    expect((await executeCommand("theme neon", ctx())).action).toBeUndefined();
  });

  it("whoami uses the injected environment", async () => {
    expect(text(await executeCommand("whoami", ctx()))).toContain("Europe/London");
  });

  it("commits formats GitHub responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse([{ sha: "abcdef123456", commit: { message: "Add lattice\n\nbody", author: { date: new Date(0).toISOString() } } }]),
      );
    const out = text(await executeCommand("commits", ctx({ fetch: fetchMock })));
    expect(out).toContain("abcdef1");
    expect(out).toContain("Add lattice");
    expect(out).not.toContain("body");
  });

  it("commits reports rate limiting and network failures without throwing", async () => {
    const limited = vi.fn().mockResolvedValue(jsonResponse({}, 403));
    expect(text(await executeCommand("commits", ctx({ fetch: limited })))).toContain("Rate limited");
    const offline = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    expect(text(await executeCommand("commits", ctx({ fetch: offline })))).toContain("Network error");
  });

  it("times out slow requests", async () => {
    vi.useFakeTimers();
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    const pending = executeCommand("joke", ctx({ fetch: hanging as unknown as typeof fetch }));
    await vi.advanceTimersByTimeAsync(8000);
    expect(text(await pending)).toContain("Timed out");
    vi.useRealTimers();
  });

  it("treats remote content as plain text segments, never markup", async () => {
    const evil = '<img src=x onerror="alert(1)">';
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ joke: evil }));
    const r = await executeCommand("joke", ctx({ fetch: fetchMock }));
    expect(r.lines.flat().every((s) => s.kind === "text")).toBe(true);
    expect(text(r)).toBe(evil); // rendered by React as text, so it is inert
  });

  it("fox only links to randomfox.ca images", async () => {
    const bad = vi.fn().mockResolvedValue(jsonResponse({ image: "javascript:alert(1)" }));
    const r = await executeCommand("fox", ctx({ fetch: bad }));
    expect(r.lines.flat().some((s) => s.kind === "link")).toBe(false);
  });
});

describe("complete", () => {
  it("completes command names and arguments", () => {
    expect(complete("ski")).toEqual(["skills"]);
    expect(complete("goto ex")).toEqual(["goto experience"]);
    expect(complete("theme a")).toEqual(["theme amber"]);
  });
});

describe("helpers", () => {
  it("editDistance and relativeTime", () => {
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(relativeTime(new Date(0).toISOString(), 3 * 86_400_000)).toBe("3d ago");
  });

  it("treats prototype keys as unknown input instead of crashing", async () => {
    for (const key of ["constructor", "__proto__", "toString"]) {
      expect(() => complete(`${key} x`)).not.toThrow();
      expect(() => complete(`theme ${key}`)).not.toThrow();
      const r = await executeCommand(`theme ${key}`, ctx());
      expect(r.action).toBeUndefined();
    }
  });
});

describe("stats", () => {
  it("prints the YouTrack and GitHub snapshot with its date", async () => {
    const out = text(await executeCommand("stats", ctx()));
    expect(out).toMatch(/\d+ logged, \d+ resolved over \d+ sprints/);
    expect(out).toContain("public");
    expect(out).toMatch(/snapshot from \d{1,2} \w{3} \d{4}/);
  });
});
