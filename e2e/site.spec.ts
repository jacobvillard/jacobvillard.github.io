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
    await expect(page.locator("#top").getByRole("link", { name: "CV", exact: true })).toHaveAttribute("href", "/cv");
    expect(errors).toEqual([]);
  });

  test("has every homepage section in the specified order", async ({ page }) => {
    await page.goto("/");
    const expected = ["top", "work", "experience", "skills", "education", "writing", "versions", "contact"];
    // Poll: under parallel load the page may still be rendering when it first settles.
    await expect
      .poll(async () => {
        const ids = await page.locator("main section[id]").evaluateAll((sections) => sections.map((s) => s.id));
        return ids.filter((id) => expected.includes(id));
      })
      .toEqual(expected);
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

  test("skills link to evidence, credentials link to verification", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#skills a[href='/#role-light-wonder']").first()).toBeAttached();
    await expect(page.locator("#education a[href^='https://academy.claude.com/verify/']")).toHaveCount(2);
    await expect(page.locator("#education")).toContainText("Religious Studies");
  });

  test("project cards contain the playable demos", async ({ page }) => {
    await page.goto("/");
    const card = (title: string) => page.locator(`#work figure[aria-label='Playable demo: ${title}']`);
    await card("Hierarchical A* viewer").scrollIntoViewIfNeeded();
    await expect(card("Hierarchical A* viewer").locator("canvas")).toBeVisible();
    await expect(card("Hierarchical A* viewer")).toContainText("derived from the original Unity C# source");
    await card("Brewing station").scrollIntoViewIfNeeded();
    await card("Brewing station").getByRole("button", { name: "Water", exact: true }).click();
    await expect(card("Brewing station")).toContainText("0.25 / 1");
    await card("Tetris inventory").scrollIntoViewIfNeeded();
    await expect(card("Tetris inventory").locator("[role=group][aria-label^='Chest grid'] button").first()).toBeVisible();
  });

  test("the web CV matches the PDF's sections and offers the PDF", async ({ page }) => {
    await page.goto("/cv");
    await expect(page.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", "/resume.pdf");
    for (const heading of ["Summary", "Experience", "Projects", "Technical skills", "Certifications", "Education"]) {
      await expect(page.locator("#cv").getByRole("heading", { name: heading, exact: true })).toBeVisible();
    }
    await expect(page.locator("#cv")).toContainText("Foundational C# with Microsoft");
    await page.locator("#cv").getByRole("link", { name: "Development Blog" }).click();
    await expect(page).toHaveURL(/\/notes\?kind=devlog$/);
    await expect(page.getByRole("button", { name: /Fallen Vestige dev logs/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("archive preview links into the archive page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Browse all \d+ projects/ })).toHaveAttribute("href", "/work/archive");
    await page.locator("#work a[href='/work/archive#fps-demo']").click();
    await expect(page).toHaveURL(/\/work\/archive#fps-demo$/);
    await expect(page.locator("#fps-demo")).toBeInViewport();
  });

  test("content is fully visible with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
    const hidden = await page
      .locator("[data-reveal]")
      .evaluateAll((elements) => elements.filter((el) => getComputedStyle(el).opacity !== "1").length);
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
    ["/notes", "Writing"],
    ["/cv", "Jacob Villard"],
    ["/notes/astar-pathfinding", "A* Pathfinding"],
    ["/notes/tetris-inventory-journey", "Tetris"],
    ["/notes/fygp-level-design", "Level Design"],
    ["/notes/fygp-final-post", "Final Post"],
    ["/notes/fygp-enemy-behaviour", "Enemy Behaviour"],
    ["/notes/fygp-ui-and-systems", "UI and Systems"],
    ["/notes/fygp-player-items-interaction", "Player, Items"],
    ["/notes/fygp-level-prototyping", "Level Prototyping"],
    ["/notes/portfolio-website-v2", "Portfolio Website"],
    ["/notes/poly-racer", "Poly Racer"],
    ["/notes/digital-narrative", "Digital Narrative"],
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
    // Poll: under parallel load the section may not have rendered when the page first settles.
    await expect
      .poll(async () => {
        const hrefs = await page.locator("#versions a[href^='/siteHist']").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
        return [...new Set(hrefs)].sort();
      })
      .toEqual(["/siteHist/index.html", "/siteHist/oldSite/index.html", "/siteHist/v3/"]);
  });
});

test.describe("interactive demos", () => {
  test("pathfinding lab measures both algorithms", async ({ page }) => {
    await page.goto("/lab/pathfinding");
    await expect(page.getByText("median time").first()).toBeVisible();
    await page.getByRole("radio", { name: "Hierarchical A*" }).click();
    await expect(page.getByRole("radio", { name: "Hierarchical A*" })).toHaveAttribute("aria-checked", "true");
  });

  test("case studies with a showcase say it is derived from the original source", async ({ page }) => {
    for (const slug of ["hierarchical-astar", "tetris-inventory", "potion-shop"]) {
      await page.goto(`/work/${slug}`);
      const frame = page.locator("figure[aria-labelledby=showcase-title]");
      await expect(frame).toContainText("derived from the original Unity C# source");
      await expect(frame.locator("a[href^='https://github.com/jacobvillard/']").first()).toBeAttached();
    }
  });

  test("the A* viewer uses the original 10 × 10 clusters", async ({ page }) => {
    await page.goto("/work/hierarchical-astar");
    await expect(page.getByText("10×10").first()).toBeVisible();
  });

  test("inventory: keyboard moves an item from the chest into the inventory", async ({ page }) => {
    await page.goto("/work/tetris-inventory");
    const item = page.locator("[role=group][aria-label^='Chest grid'] button").first();
    await item.focus();
    await page.keyboard.press("Enter");
    for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(page.locator("p.sr-only[aria-live]")).toContainText("placed in the inventory");
    await expect(page.locator("[role=group][aria-label^='Inventory grid'] button")).toHaveCount(1);
  });

  test("potion: brewing Health with the real recipe succeeds", async ({ page }) => {
    await page.goto("/work/potion-shop");
    const b = (name: string) => page.getByRole("button", { name, exact: true });
    for (let i = 0; i < 4; i++) await b("Water").click();
    for (let i = 0; i < 4; i++) await b("Honey").click();
    await b("Rose").click();
    await b("Rose").click();
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "dry", exact: true }).first().click();
    await expect(page.getByRole("button", { name: "to cauldron →" })).toHaveCount(2, { timeout: 5000 });
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "to cauldron →" }).first().click();
    await b("Boil").click();
    await expect(b("Boiled")).toBeVisible({ timeout: 5000 });
    await b("Strike with staff").click();
    await expect(page.getByText("Health potion")).toBeVisible();
  });
});
