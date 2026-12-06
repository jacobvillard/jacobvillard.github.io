/**
 * Terminal output is structured data, never HTML. The UI maps each segment to
 * a React node, so text from any source (including remote APIs) is always
 * rendered as text — there is no innerHTML anywhere in the terminal.
 */
export type Tone = "default" | "muted" | "signal" | "path" | "danger";

export type Segment =
  | { kind: "text"; text: string; tone?: Tone }
  | { kind: "link"; text: string; href: string; external?: boolean }
  | { kind: "command"; text: string; command?: string };

export type Line = Segment[];

export type CommandAction =
  | { type: "navigate"; to: string }
  | { type: "open-url"; href: string }
  | { type: "clear" }
  | { type: "close" }
  | { type: "theme"; accent: string | null };

export interface CommandResult {
  lines: Line[];
  action?: CommandAction;
}

/** Browser facts injected into commands, so the registry stays testable in Node. */
export interface TerminalEnv {
  platform: string;
  language: string;
  timezone: string;
  screen: string;
  online: boolean;
  reducedMotion: boolean;
  canvas: boolean;
  sessionStart: number;
  now: () => number;
}

export interface CommandContext {
  signal: AbortSignal;
  history: string[];
  env: TerminalEnv;
  fetch: typeof fetch;
}

export type CommandGroup = "Navigate" | "About" | "Work" | "Site" | "Fun";

export interface CommandDefinition {
  name: string;
  aliases?: string[];
  summary: string;
  usage?: string;
  group: CommandGroup;
  hidden?: boolean;
  /** True if the command does network I/O (the UI shows the A* loader). */
  async?: boolean;
  run(args: string[], ctx: CommandContext): CommandResult | Promise<CommandResult>;
}
