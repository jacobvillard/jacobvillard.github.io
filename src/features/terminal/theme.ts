import { THEMES } from "./commands";
import { own } from "@/lib/own";

const STORAGE_KEY = "jv-theme";

/** Applies an accent theme by overriding the --signal token (null resets). */
export function applyTheme(name: string | null): void {
  const root = document.documentElement;
  const value = name ? own(THEMES, name) : undefined;
  if (value) root.style.setProperty("--signal", value);
  else root.style.removeProperty("--signal");
  try {
    if (value) localStorage.setItem(STORAGE_KEY, name!);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable (private mode) — theme just won't persist */
  }
}

/** Restores a theme chosen in a previous visit. Called once at start-up. */
export function applyStoredTheme(): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const storedValue = stored ? own(THEMES, stored) : undefined;
    if (storedValue) document.documentElement.style.setProperty("--signal", storedValue);
  } catch {
    /* ignore */
  }
}
