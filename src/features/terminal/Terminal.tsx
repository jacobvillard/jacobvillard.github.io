import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AStarLoader } from "@/components/loader/AStarLoader";
import { currentVersion } from "@/content/versions";
import { prefersReducedMotion } from "@/hooks/useReducedMotion";
import { complete, executeCommand, isAsyncInput, parseInput } from "./commands";
import { terminalController } from "./controller";
import { applyTheme } from "./theme";
import type { CommandAction, CommandContext, Line, Segment, Tone } from "./types";

interface Entry {
  id: number;
  input?: string;
  lines: Line[];
  pending?: boolean;
}

const MAX_ENTRIES = 200;
const HISTORY_KEY = "jv-terminal-history";
const SESSION_START = Date.now();

const toneClass: Record<Tone, string> = {
  default: "text-fg/90",
  muted: "text-muted",
  signal: "text-signal",
  path: "text-path",
  danger: "text-danger",
};

const welcome = (): Line[] => [
  [{ kind: "text", text: `jacobvillard.com — portfolio v${currentVersion.version}`, tone: "signal" }],
  [
    { kind: "text", text: "Type ", tone: "muted" },
    { kind: "command", text: "help" },
    { kind: "text", text: " or try ", tone: "muted" },
    { kind: "command", text: "projects" },
    { kind: "text", text: ", ", tone: "muted" },
    { kind: "command", text: "run astar" },
    { kind: "text", text: ", ", tone: "muted" },
    { kind: "command", text: "verhistory" },
    { kind: "text", text: ".", tone: "muted" },
  ],
];

function loadHistory(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function browserEnv(): CommandContext["env"] {
  return {
    platform: (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || "unknown",
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${window.screen.width}×${window.screen.height}`,
    online: navigator.onLine,
    reducedMotion: prefersReducedMotion(),
    canvas: !!document.createElement("canvas").getContext("2d"),
    sessionStart: SESSION_START,
    now: () => Date.now(),
  };
}

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/**
 * The floating terminal. A simulated shell: input is parsed and dispatched to
 * the command registry in commands.ts; output is structured segments rendered
 * as React nodes. Open with the launcher, the header button or the ` key.
 */
export default function Terminal() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false); // drives the enter/exit transition
  const [maximised, setMaximised] = useState(false);
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: 0, lines: welcome() }]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>(loadHistory);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [busy, setBusy] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const nextId = useRef(1);

  const suggestion = input ? complete(input)[0] : undefined;
  const ghost = suggestion && suggestion.startsWith(input.toLowerCase()) ? suggestion.slice(input.length) : "";
  const suggestions = input && !input.includes(" ") ? complete(input).slice(0, 6) : [];

  // ---- open / close with a CSS transition (kept mounted while closing) -------
  const hideTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const show = useCallback(() => {
    // Cancel a close still in progress, or it would shut the terminal again after reopening.
    window.clearTimeout(hideTimer.current);
    setOpen(true);
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const hide = useCallback((restoreFocus = true) => {
    setVisible(false);
    const delay = prefersReducedMotion() ? 0 : 320;
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setOpen(false);
      if (restoreFocus) launcherRef.current?.focus();
    }, delay);
  }, []);

  useEffect(() => {
    if (open && visible) inputRef.current?.focus({ preventScroll: true });
  }, [open, visible]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [entries]);

  // ---- running commands --------------------------------------------------------
  const perform = useCallback(
    (action: CommandAction | undefined) => {
      if (!action) return;
      switch (action.type) {
        case "clear":
          setEntries([]);
          break;
        case "close":
          hide();
          break;
        case "theme":
          applyTheme(action.accent);
          break;
        case "open-url":
          window.open(action.href, "_blank", "noopener,noreferrer");
          break;
        case "navigate": {
          const [path, hash] = action.to.split("#");
          navigate(path || "/");
          if (hash) {
            // Wait for the route to render, then scroll to the section.
            window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" }), 60);
          } else {
            window.scrollTo({ top: 0 });
          }
          if (window.innerWidth < 640) hide(false);
          break;
        }
      }
    },
    [hide, navigate],
  );

  // One command at a time: a second run would overwrite abortRef, so Ctrl+C could no longer cancel the first.
  const busyRef = useRef(false);

  const run = useCallback(
    async (raw: string) => {
      if (busyRef.current) return;
      const trimmed = raw.trim();
      setInput("");
      setHistoryIndex(-1);
      const id = nextId.current++;
      if (!trimmed) {
        setEntries((e) => [...e, { id, input: "", lines: [] }].slice(-MAX_ENTRIES));
        return;
      }

      const nextHistory = [...history.filter((h) => h !== trimmed), trimmed].slice(-50);
      setHistory(nextHistory);
      try {
        sessionStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
      } catch {
        /* ignore */
      }

      const controller = new AbortController();
      abortRef.current = controller;
      busyRef.current = true;
      const pending = isAsyncInput(trimmed);
      setBusy(true);
      setEntries((e) => [...e, { id, input: trimmed, lines: [], pending }].slice(-MAX_ENTRIES));

      const result = await executeCommand(trimmed, {
        signal: controller.signal,
        history: nextHistory,
        env: browserEnv(),
        fetch: window.fetch.bind(window),
      });
      abortRef.current = null;
      busyRef.current = false;
      setBusy(false);
      if (result.action?.type === "clear") {
        setEntries([]);
        return;
      }
      setEntries((e) => e.map((entry) => (entry.id === id ? { ...entry, lines: result.lines, pending: false } : entry)));
      perform(result.action);
      inputRef.current?.focus({ preventScroll: true });
    },
    [history, perform],
  );

  // ---- external requests + global shortcut --------------------------------------
  useEffect(
    () =>
      terminalController.subscribe((request) => {
        if (request.type === "close") hide();
        else if (request.type === "toggle") {
          if (open) hide();
          else show();
        }
        else {
          show();
          if (request.command) void run(request.command);
        }
      }),
    [hide, open, run, show],
  );

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "`" && !isTypingTarget(event.target) && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        if (open) hide();
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hide, open, show]);

  // ---- prompt keyboard handling -------------------------------------------------
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (!busy) void run(input);
    } else if (event.key === "Tab" || (event.key === "ArrowRight" && ghost && event.currentTarget.selectionStart === input.length)) {
      if (suggestion) {
        event.preventDefault();
        setInput(suggestion + (event.key === "Tab" && !suggestion.includes(" ") ? " " : ""));
      } else if (event.key === "Tab") {
        event.preventDefault();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) return;
      const index = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(index);
      setInput(history[history.length - 1 - index]);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const index = historyIndex - 1;
      setHistoryIndex(Math.max(index, -1));
      setInput(index >= 0 ? history[history.length - 1 - index] : "");
    } else if (event.key === "Escape") {
      event.preventDefault();
      hide();
    } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
    } else if (event.ctrlKey && event.key.toLowerCase() === "c" && abortRef.current) {
      event.preventDefault();
      abortRef.current.abort();
    }
  };

  const renderSegment = (segment: Segment, key: number): ReactNode => {
    if (segment.kind === "text") return <span key={key} className={toneClass[segment.tone ?? "default"]}>{segment.text}</span>;
    if (segment.kind === "command") {
      return (
        <button key={key} type="button" onClick={() => void run(segment.command ?? segment.text)} className="text-fg underline decoration-line/30 underline-offset-2 hover:text-signal hover:decoration-signal">
          {segment.text}
        </button>
      );
    }
    if (segment.external) {
      return <a key={key} href={segment.href} target="_blank" rel="noopener noreferrer" className="text-path underline decoration-path/40 underline-offset-2 hover:decoration-path">{segment.text}</a>;
    }
    return <Link key={key} to={segment.href} className="text-path underline decoration-path/40 underline-offset-2 hover:decoration-path">{segment.text}</Link>;
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={show}
        aria-label="Open the interactive terminal"
        aria-expanded={open}
        className={`btn fixed bottom-4 right-4 z-40 h-9 bg-ink/90 px-3 text-[0.72rem] backdrop-blur-sm transition-[opacity,transform] duration-base ease-out ${open ? "pointer-events-none translate-y-2 opacity-0" : "opacity-100"}`}
      >
        <span className="text-signal">$</span> terminal
        <kbd className="hidden border hairline px-1 text-[0.65rem] text-faint md:inline">`</kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Interactive terminal"
          className={`fixed z-50 flex flex-col overflow-hidden border bg-surface/95 font-mono text-[0.8rem] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] backdrop-blur-md hairline
            origin-bottom-right transition-[opacity,transform,width,height] duration-base ease-out
            inset-x-0 bottom-0 h-[75vh] sm:inset-x-auto sm:bottom-4 sm:right-4
            ${maximised ? "sm:h-[72vh] sm:w-[min(920px,calc(100vw-2rem))]" : "sm:h-[400px] sm:w-[min(580px,calc(100vw-2rem))]"}
            ${visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[0.98] opacity-0"}`}
          onClick={(e) => {
            if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.focusInput) inputRef.current?.focus();
          }}
        >
          <div className="flex h-9 shrink-0 items-center justify-between border-b px-3 hairline">
            <span className="text-[0.72rem] text-muted">
              jv@portfolio<span className="text-faint">:</span>~
            </span>
            <div className="flex items-center gap-1">
              <button type="button" className="hidden h-6 w-6 items-center justify-center text-muted hover:text-fg sm:flex" aria-label={maximised ? "Restore terminal size" : "Maximise terminal"} onClick={() => setMaximised((m) => !m)}>
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" /></svg>
              </button>
              <button type="button" className="flex h-6 w-6 items-center justify-center text-muted hover:text-fg" aria-label="Close terminal" onClick={() => hide()}>
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" /></svg>
              </button>
            </div>
          </div>

          <div ref={logRef} role="log" aria-live="polite" className="flex-1 overflow-y-auto px-4 py-3 leading-relaxed" data-focus-input="true">
            {entries.map((entry) => (
              <div key={entry.id} className="mb-2">
                {entry.input !== undefined && (
                  <div>
                    <span className="text-signal">$ </span>
                    <span className="text-fg">{entry.input}</span>
                  </div>
                )}
                {entry.pending ? (
                  <AStarLoader size="sm" label={`Running ${parseInput(entry.input ?? "").name}`} className="my-1" />
                ) : (
                  entry.lines.map((l, i) => (
                    <div key={i} className="whitespace-pre-wrap break-words">
                      {l.length ? l.map(renderSegment) : " "}
                    </div>
                  ))
                )}
              </div>
            ))}

            <div className="flex items-center">
              <span className="text-signal">$&nbsp;</span>
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value.slice(0, 200));
                    setHistoryIndex(-1);
                  }}
                  onKeyDown={onKeyDown}
                  aria-label="Terminal command"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="relative z-10 w-full bg-transparent text-fg caret-signal outline-none"
                />
                <span aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-pre text-faint">
                  <span className="invisible">{input}</span>
                  {ghost}
                </span>
              </div>
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="flex shrink-0 gap-2 overflow-x-auto border-t px-3 py-2 hairline" aria-label="Suggestions">
              {suggestions.map((s) => (
                <button key={s} type="button" className="chip hover:text-fg" onClick={() => { setInput(s + " "); inputRef.current?.focus(); }}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
