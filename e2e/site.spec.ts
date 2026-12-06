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
  // Each archive must actually render its own content, not just answer 200.
  for (const [label, path, content] of [
    ["v1.0.0", "/siteHist/oldSite/index.html", "Reverse Pong"],
    ["v2.1.0", "/siteHist/index.html", "Creative and passionate game designer"],
    ["v3.0.1", "/siteHist/v3/", "JacobVillard/Dev"],
    ["v3.0.1 deep link", "/siteHist/v3/blog/AStar/", "A* Pathfinding Project"],
  ] as const) {
    test(`${label} renders its own content and stays in the archive`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("body")).toContainText(content);
      await expect(page.locator("#hero-title")).toHaveCount(0); // not the v4 app
      expect(new URL(page.url()).pathname.startsWith("/siteHist")).toBe(true);
    });
  }

  test("the archived v3 terminal shows API text as text, not HTML", async ({ page }) => {
    // A hostile reply from a third-party API must not inject markup into the archive (same origin as v4).
    await page.route("https://randomfox.ca/**", (route) =>
      route.fulfill({ json: { image: "https://randomfox.ca/images/1.jpg <img src=x onerror=window.__pwned=1>" } }),
    );
    await page.goto("/siteHist/v3/");
    const input = page.getByPlaceholder("Type a command...");
    if (!(await input.isVisible()))
      await page
        .locator("button")
        .filter({ hasText: /terminal/i })
        .first()
        .click();
    await input.fill("fox");
    await input.press("Enter");
    const output = page.locator("div.text-terminal-cyan").last();
    await expect(output).toContainText("<img src=x onerror=window.__pwned=1>");
    await expect(output.locator("img")).toHaveCount(0);
    await expect(output.locator("a")).toHaveAttribute("href", "https://randomfox.ca/images/1.jpg");
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  });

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

test("the mobile menu scrolls so every link is reachable in landscape", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 330 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.locator("#mobile-menu");
  await expect(menu).toBeVisible();
  // The panel fills the viewport below the header (not clipped by the header's box).
  const box = await menu.boundingBox();
  expect(box && box.height).toBeGreaterThan(200);
  const cv = menu.getByRole("link", { name: "CV", exact: true });
  await cv.scrollIntoViewIfNeeded();
  await expect(cv).toBeInViewport();
  await cv.click();
  await expect(page).toHaveURL(/\/cv$/);
});

test.describe("GitHub Pages artifact", () => {
  test("direct links to real pages answer 200 and render", async ({ page, request }) => {
    for (const path of ["/cv/", "/notes/", "/lab/pathfinding/", "/work/fallen-vestige/", "/work/archive/", "/notes/astar-pathfinding/"]) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
    const response = await page.goto("/work/fallen-vestige");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Fallen Vestige");
  });

  test("routes without a trailing slash redirect the way Pages does", async ({ request }) => {
    const response = await request.get("/cv", { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe("/cv/");
  });

  test("unknown paths answer 404 and still show the not-found page", async ({ page }) => {
    const response = await page.goto("/definitely/not/here");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("No path to this page.");
  });

  test("the build ships CNAME and .nojekyll", async ({ request }) => {
    expect((await (await request.get("/CNAME")).text()).trim()).toBe("jacobvillard.com");
    expect((await request.get("/.nojekyll")).status()).toBe(200);
  });

  test("a malformed URL fragment doesn't break the page", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/#%");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jacob Villard");
    expect(errors).toEqual([]);
  });
});

test.describe("interactive demos", () => {
  test("the pathfinding grid can be edited and solved with the keyboard alone", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard editing is a desktop interaction");
    await page.goto("/lab/pathfinding");
    const grid = page.getByRole("application", { name: /Pathfinding grid/ });
    await expect(grid).toBeVisible();
    // Tab to "Clear walls", press it, then keep tabbing to the grid.
    const tabTo = async (matches: () => Promise<boolean>) => {
      for (let i = 0; i < 80 && !(await matches()); i++) await page.keyboard.press("Tab");
      expect(await matches()).toBe(true);
    };
    await tabTo(() => page.evaluate(() => document.activeElement?.textContent?.trim() === "Clear walls"));
    await page.keyboard.press("Enter");
    await tabTo(() => page.evaluate(() => document.activeElement?.getAttribute("role") === "application"));
    const cursor = page.getByTestId("grid-cursor");
    await expect(cursor).toContainText("start");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await expect(cursor).toContainText("Wall placed");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("g");
    await expect(cursor).toContainText("Goal moved");
    await expect(page.locator("p[aria-live=polite]").filter({ hasText: "found a path" })).toHaveCount(1);
  });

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

  test("inventory: looted items survive new chests, including one held when the chest changes", async ({ page }) => {
    await page.goto("/work/tetris-inventory");
    const chest = page.locator("[role=group][aria-label^='Chest grid'] button");
    const inventory = page.locator("[role=group][aria-label^='Inventory grid'] button");
    // Carry the chest's first item into the inventory, `down` rows below the top.
    const loot = async (down: number) => {
      await chest.first().focus();
      await page.keyboard.press("Enter");
      for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowLeft");
      for (let i = 0; i < down; i++) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(page.locator("p.sr-only[aria-live]")).toContainText("placed in the inventory");
    };
    const newChest = page.getByRole("button", { name: "New chest", exact: true });
    await loot(0);
    await expect(inventory).toHaveCount(1);
    // Item ids used to restart at chest-0 in every chest, so this second loot silently vanished.
    await newChest.click();
    await loot(5);
    await expect(inventory).toHaveCount(2);
    // Pick an inventory item up, then open a new chest: it goes back, it isn't deleted.
    await inventory.first().focus();
    await page.keyboard.press("Enter");
    await newChest.click();
    await expect(inventory).toHaveCount(2);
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
    // Start the next batch while the potion is still being bottled: the bottling timer must not wipe it.
    await b("Water").click();
    await page.waitForTimeout(2200);
    await expect(page.getByRole("img", { name: /^Cauldron:/ })).toHaveAttribute("aria-label", "Cauldron: water 0.25");
  });
});
