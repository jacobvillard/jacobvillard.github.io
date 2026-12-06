import { expect, test, type Page } from "@playwright/test";

/** Fails the test on any uncaught page error. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;

test.describe("home page", () => {
  test("boots, removes the loader and shows the professional summary", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jacob Villard");
    await expect(page.locator("#boot")).toHaveCount(0);
    await expect(page.getByText("Software QA Tester", { exact: false }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Download CV" })).toHaveAttribute("href", "/resume.pdf");
    expect(errors).toEqual([]);
  });

  test("has every homepage section in the specified order", async ({ page }) => {
    await page.goto("/");
    const ids = await page.locator("main section[id]").evaluateAll((sections) => sections.map((s) => s.id));
    const expected = ["top", "work", "experience", "skills", "education", "writing", "versions", "contact"];
    expect(ids.filter((id) => expected.includes(id))).toEqual(expected);
  });

  test("primary navigation scrolls to a section", async ({ page }) => {
    test.skip(isMobile(page), "desktop navigation");
    await page.goto("/");
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Experience" }).click();
    await expect(page.locator("#experience")).toBeInViewport();
  });

  test("mobile menu opens and navigates", async ({ page }) => {
    test.skip(!isMobile(page), "mobile navigation");
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Contact" }).click();
    await expect(page.locator("#contact")).toBeInViewport();
  });

  test("content is fully visible with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
    const hidden = await page.locator("[data-reveal]").evaluateAll(
      (elements) => elements.filter((el) => getComputedStyle(el).opacity !== "1").length,
    );
    expect(hidden).toBe(0);
  });
});

test.describe("routes", () => {
  const routes = [
    ["/work/fallen-vestige", "Fallen Vestige"],
    ["/work/hierarchical-astar", "Hierarchical A*"],
    ["/work/gobsmacked", "Gobsmacked"],
    ["/work/potion-shop", "Potion Shop"],
    ["/work/tetris-inventory", "Tetris"],
    ["/work/archive", "Archive"],
    ["/lab/pathfinding", "Pathfinding lab"],
    ["/notes/portfolio-v4", "How v4 was built"],
    ["/notes/portfolio-v3", "v3"],
    ["/notes/fps-demo", "FPS"],
    ["/notes/accessibility-dissertation", "Accessibility"],
    ["/notes/crazy-chess", "chess"],
    ["/notes/imager", "social media app"],
  ] as const;

  for (const [path, title] of routes) {
    test(`${path} renders`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
      expect(errors).toEqual([]);
    });
  }

  test("unknown routes show the 404 page", async ({ page }) => {
    await page.goto("/definitely/not/here");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("No path to this page.");
  });

  test("prototype-named slugs show the 404 page instead of crashing", async ({ page }) => {
    for (const path of ["/notes/constructor", "/work/__proto__", "/notes/toString"]) {
      const errors = trackErrors(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("No path to this page.");
      expect(errors).toEqual([]);
    }
  });

  test("old v3 blog URLs redirect to their new homes", async ({ page }) => {
    await page.goto("/blog/AStar");
    await expect(page).toHaveURL(/\/work\/hierarchical-astar$/);
    await page.goto("/blog/EmuWar");
    await expect(page).toHaveURL(/\/work\/archive$/);
  });
});

test.describe("terminal", () => {
  async function openTerminal(page: Page) {
    await page.goto("/");
    await page.getByRole("button", { name: "Open the interactive terminal" }).last().click();
    const input = page.getByRole("textbox", { name: "Terminal command" });
    await expect(input).toBeFocused();
    return input;
  }

  test("runs help and verhistory", async ({ page }) => {
    const input = await openTerminal(page);
    const dialog = page.getByRole("dialog", { name: "Interactive terminal" });
    await input.fill("help");
    await input.press("Enter");
    await expect(dialog).toContainText("verhistory");
    await input.fill("verhistory");
    await input.press("Enter");
    await expect(dialog).toContainText("v3.0.1");
    await expect(dialog).toContainText("v4.0.0");
  });

  test("renders command output as text, never HTML", async ({ page }) => {
    const input = await openTerminal(page);
    const dialog = page.getByRole("dialog", { name: "Interactive terminal" });
    await input.fill('echo <img src=x onerror="window.__pwned=1">');
    await input.press("Enter");
    await expect(dialog).toContainText("<img src=x");
    await expect(dialog.locator("img")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  });

  test("suggests a close match for typos", async ({ page }) => {
    const input = await openTerminal(page);
    await input.fill("hepl");
    await input.press("Enter");
    await expect(page.getByRole("dialog", { name: "Interactive terminal" })).toContainText("help");
  });

  test("Escape closes the terminal", async ({ page }) => {
    const input = await openTerminal(page);
    await input.press("Escape");
    await expect(page.getByRole("dialog", { name: "Interactive terminal" })).toBeHidden();
  });
});

test.describe("portfolio archive", () => {
  for (const [label, path] of [
    ["v1.0.0", "/siteHist/oldSite/index.html"],
    ["v2.1.0", "/siteHist/index.html"],
    ["v3.0.1", "/siteHist/v3/"],
    ["v3.0.1 deep link", "/siteHist/v3/blog/AStar/"],
  ] as const) {
    test(`${label} is served and stays in the archive`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await page.waitForTimeout(500);
      expect(new URL(page.url()).pathname.startsWith("/siteHist")).toBe(true);
    });
  }

  test("version timeline launch links point at the archives", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page.locator("#versions a[href^='/siteHist']").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(new Set(hrefs)).toEqual(new Set(["/siteHist/oldSite/index.html", "/siteHist/index.html", "/siteHist/v3/"]));
  });
});

test.describe("interactive demos", () => {
  test("pathfinding lab measures both algorithms", async ({ page }) => {
    await page.goto("/lab/pathfinding");
    await expect(page.getByText("median time").first()).toBeVisible();
    await page.getByRole("radio", { name: "Hierarchical A*" }).click();
    await expect(page.getByRole("radio", { name: "Hierarchical A*" })).toHaveAttribute("aria-checked", "true");
  });

  test("inventory demo is keyboard operable", async ({ page }) => {
    await page.goto("/work/tetris-inventory");
    const shield = page.getByRole("button", { name: /^Shield/ }).first();
    await shield.focus();
    await page.keyboard.press("Enter");
    for (const key of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowDown", "ArrowDown"]) {
      await page.keyboard.press(key);
    }
    await page.keyboard.press("Enter");
    await expect(page.getByText(/Shield placed at column/)).toBeAttached();
  });
});
