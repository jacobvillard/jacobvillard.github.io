/**
 * Tiny pub-sub so any part of the site (header button, hero hint, keyboard
 * shortcut) can open the terminal without prop-drilling or a global store.
 * The Terminal component is the only subscriber.
 */
export type TerminalRequest = { type: "open"; command?: string } | { type: "close" } | { type: "toggle" };

type Listener = (request: TerminalRequest) => void;
const listeners = new Set<Listener>();

export const terminalController = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Opens the terminal, optionally running a command immediately. */
  open(command?: string) {
    listeners.forEach((l) => l({ type: "open", command }));
  },
  close() {
    listeners.forEach((l) => l({ type: "close" }));
  },
  toggle() {
    listeners.forEach((l) => l({ type: "toggle" }));
  },
};
