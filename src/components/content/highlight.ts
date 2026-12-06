/**
 * A deliberately small syntax highlighter for C#, C++ and TypeScript
 * excerpts. One combined regex, scanned left to right, produces typed tokens;
 * the CodeBlock renders them as React spans (never innerHTML). Good enough for
 * short case-study snippets without shipping a 100KB highlighting library.
 */
export type TokenType = "comment" | "string" | "keyword" | "type" | "number" | "attr" | "fn" | "plain";

export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = new Set(
  (
    "abstract as async await base bool break case catch char class const continue default delegate do double else enum " +
    "event explicit extern false finally float for foreach from function get if implements import in int interface internal " +
    "is let namespace new null object operator out override private protected public readonly ref return sealed set " +
    "static string struct switch this throw true try typeof uint var virtual void while yield auto nullptr template " +
    "typename export type where select any"
  ).split(" "),
);

const PATTERN = new RegExp(
  [
    String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`(?<string>\$?@?"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\x60(?:[^\x60\\]|\\.)*\x60)`,
    String.raw`(?<attr>\[[A-Z][A-Za-z]*(?:\([^)\]]*\))?(?:,\s*[A-Z][A-Za-z]*(?:\([^)\]]*\))?)*\])`,
    String.raw`(?<number>\b\d+(?:\.\d+)?[fFdDmMuUlL]?\b)`,
    String.raw`(?<word>[A-Za-z_][A-Za-z0-9_]*)`,
  ].join("|"),
  "g",
);

export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of code.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ type: "plain", text: code.slice(last, index) });
    const groups = match.groups ?? {};
    const text = match[0];
    let type: TokenType = "plain";
    if (groups.comment) type = "comment";
    else if (groups.string) type = "string";
    else if (groups.attr) type = "attr";
    else if (groups.number) type = "number";
    else if (groups.word) {
      if (KEYWORDS.has(text)) type = "keyword";
      else if (/^[A-Z]/.test(text)) type = "type";
      else if (code[index + text.length] === "(") type = "fn";
    }
    tokens.push({ type, text });
    last = index + text.length;
  }
  if (last < code.length) tokens.push({ type: "plain", text: code.slice(last) });
  return tokens;
}
