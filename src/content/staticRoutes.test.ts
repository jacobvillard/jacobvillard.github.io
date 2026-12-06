import { describe, expect, it } from "vitest";
import { staticRoutes } from "./staticRoutes";

describe("staticRoutes", () => {
  const routes = staticRoutes();
  it("lists the main pages, every project and every note", () => {
    expect(routes).toEqual(expect.arrayContaining(["/cv", "/notes", "/lab/pathfinding", "/work/archive", "/work/fallen-vestige"]));
    expect(routes.filter((r) => r.startsWith("/notes/")).length).toBeGreaterThan(10);
  });
  it("contains only safe, unique, internal paths", () => {
    expect(new Set(routes).size).toBe(routes.length);
    for (const route of routes) expect(route).toMatch(/^\/[a-z0-9/-]+$/);
  });
  it("never shadows the archives or static folders", () => {
    for (const route of routes) expect(route).not.toMatch(/^\/(siteHist|images|files|assets)(\/|$)/);
  });
});
