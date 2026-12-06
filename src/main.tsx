/**
 * Entry point and boot sequence.
 *
 * This file is intentionally tiny: it starts the A* boot animation on the
 * static #boot screen (index.html) immediately, then loads React and the app
 * in parallel. The boot screen is dismissed the moment the app has rendered —
 * it never waits for the animation to finish (no artificial delay).
 */
import "./index.css";
import { AStarLoaderRenderer, type LoaderPhase } from "@/lib/loader/AStarLoaderRenderer";
import { prefersReducedMotion } from "@/hooks/useReducedMotion";
import { applyStoredTheme } from "@/features/terminal/theme";

const BOOT_TIMEOUT_MS = 12000;
const reduced = prefersReducedMotion();
if (!reduced) document.documentElement.classList.add("motion-ok");
applyStoredTheme();

const boot = document.getElementById("boot");
const status = document.getElementById("boot-status");
const setStatus = (text: string) => {
  if (status) status.textContent = text;
};

const phaseText: Record<LoaderPhase, string> = {
  exploring: "Exploring nodes",
  reconstructing: "Reconstructing route",
  complete: "Evaluating path",
};

let renderer: AStarLoaderRenderer | null = null;
const canvas = document.getElementById("boot-canvas") as HTMLCanvasElement | null;
if (canvas) {
  try {
    renderer = new AStarLoaderRenderer(canvas, {
      cols: 28,
      rows: 15,
      cellGap: 3,
      reducedMotion: reduced,
      onPhase: (phase) => setStatus(phaseText[phase]),
    });
    renderer.start();
  } catch {
    // Canvas unavailable: the static boot text still shows until the app is ready.
  }
}

const timeout = window.setTimeout(() => {
  boot?.classList.add("boot-error");
  setStatus("Still loading");
}, BOOT_TIMEOUT_MS);

function dismissBoot() {
  window.clearTimeout(timeout);
  setStatus("Ready");
  boot?.classList.add("boot-done");
  boot?.setAttribute("aria-hidden", "true");
  // Let the fade play, then free the canvas loop and remove the node.
  const done = () => {
    renderer?.destroy();
    boot?.remove();
  };
  void (renderer?.finish() ?? Promise.resolve()).then(() => window.setTimeout(done, reduced ? 0 : 650));
}

async function start() {
  try {
    const [{ createRoot }, { default: App }, { StrictMode, createElement }] = await Promise.all([
      import("react-dom/client"),
      import("./App"),
      import("react"),
    ]);
    const root = document.getElementById("root")!;
    createRoot(root).render(createElement(StrictMode, null, createElement(App)));
    // Two frames: the first commits the React tree, the second has painted it.
    requestAnimationFrame(() => requestAnimationFrame(dismissBoot));
  } catch (error) {
    window.clearTimeout(timeout);
    boot?.classList.add("boot-error");
    setStatus("Failed to load");
    const text = document.getElementById("boot-error-text");
    if (text) text.textContent = "The site couldn't load (network error). Reload, or use the links below.";
    console.error(error);
  }
}

// After a redeploy, old lazy-chunk hashes no longer exist: reload once to get the new build.
window.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem("jv-reloaded")) return;
  sessionStorage.setItem("jv-reloaded", "1");
  event.preventDefault();
  window.location.reload();
});

void start();
