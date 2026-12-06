import { describe, expect, it } from "vitest";
import { cv } from "./cv";
import { emphasis } from "./cvText";

describe("emphasis", () => {
  it("splits bold markers into runs", () => {
    expect(emphasis("Tested **5 releases** using **Jira**.")).toEqual([
      { text: "Tested ", strong: false },
      { text: "5 releases", strong: true },
      { text: " using ", strong: false },
      { text: "Jira", strong: true },
      { text: ".", strong: false },
    ]);
  });
  it("keeps unmatched markers as text", () => {
    expect(emphasis("a ** b")).toEqual([{ text: "a ** b", strong: false }]);
  });
});

describe("cv content", () => {
  it("has no unbalanced bold markers", () => {
    const strings = [...cv.experience, ...cv.projects].flatMap((entry) => entry.bullets);
    for (const s of strings) expect((s.match(/\*\*/g) ?? []).length % 2, s).toBe(0);
  });
  it("links only to https URLs or internal routes", () => {
    const hrefs = [...cv.links, ...cv.projects.flatMap((p) => [...(p.links ?? []), ...(p.more ? [p.more] : [])])].map((l) => l.href);
    for (const href of hrefs) expect(href).toMatch(/^(https:\/\/|\/)/);
  });
});
