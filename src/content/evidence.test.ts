import { describe, expect, it } from "vitest";
import { resolveEvidence } from "./evidence";
import { skills } from "./skills";

describe("resolveEvidence", () => {
  it("resolves a project slug to its case study", () => {
    expect(resolveEvidence("fallen-vestige")).toEqual([{ kind: "route", to: "/work/fallen-vestige", label: "Fallen Vestige" }]);
  });

  it("labels known routes and honours explicit labels", () => {
    expect(resolveEvidence("/lab/pathfinding")[0]).toMatchObject({ to: "/lab/pathfinding", label: "Pathfinding lab" });
    expect(resolveEvidence({ href: "/#experience", label: "Light & Wonder" })[0]).toMatchObject({
      to: "/#experience",
      label: "Light & Wonder",
    });
  });

  it("keeps external https links external and drops anything unsafe or unknown", () => {
    expect(resolveEvidence("https://github.com/jacobvillard")[0]).toEqual({
      kind: "external",
      href: "https://github.com/jacobvillard",
      label: "github.com",
    });
    expect(resolveEvidence(["not-a-project", "javascript:alert(1)", "http://example.com"])).toEqual([]);
  });

  it("supports several links per skill", () => {
    expect(resolveEvidence(["gobsmacked", "potion-shop"]).map((l) => l.label)).toEqual(["Gobsmacked!", "Potion Shop"]);
  });

  it("every evidence entry in the skills data resolves", () => {
    for (const group of skills) {
      for (const item of group.items) {
        const expected = item.evidence === undefined ? 0 : Array.isArray(item.evidence) ? item.evidence.length : 1;
        expect(resolveEvidence(item.evidence), `${group.name} → ${item.name}`).toHaveLength(expected);
      }
    }
  });
});
