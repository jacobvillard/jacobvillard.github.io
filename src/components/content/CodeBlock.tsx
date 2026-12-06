import { useMemo, useState } from "react";
import { tokenize, type TokenType } from "./highlight";

const tokenClass: Record<TokenType, string> = {
  comment: "text-faint italic",
  string: "text-path",
  keyword: "text-signal",
  type: "text-fg",
  number: "text-path",
  attr: "text-muted",
  fn: "text-fg",
  plain: "text-fg/70",
};

interface CodeBlockProps {
  code: string;
  language: "csharp" | "cpp" | "ts";
  /** File name shown in the header, e.g. "AgentNav.cs". */
  file: string;
  /** Link to the file in its public repository. */
  href?: string;
  caption?: string;
}

/** Syntax-highlighted excerpt with a file header, source link and copy button. */
export function CodeBlock({ code, language, file, href, caption }: CodeBlockProps) {
  const tokens = useMemo(() => tokenize(code.replace(/^\n+|\s+$/g, "")), [code]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  };

  return (
    <figure className="not-prose my-10 max-w-none">
      <div className="border bg-surface hairline">
        <div className="flex items-center justify-between border-b px-4 py-2 hairline">
          <span className="font-mono text-[0.72rem] text-muted">
            {file} <span className="text-faint">· {language === "csharp" ? "C#" : language === "cpp" ? "C++" : "TypeScript"}</span>
          </span>
          <span className="flex items-center gap-4 font-mono text-[0.7rem]">
            <button type="button" onClick={copy} className="text-faint hover:text-fg" aria-label={`Copy ${file} excerpt`}>
              {copied ? "copied" : "copy"}
            </button>
            {href && (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-faint hover:text-fg">
                source ↗
              </a>
            )}
          </span>
        </div>
        <pre className="overflow-x-auto p-4 text-[0.8rem] leading-[1.7]" tabIndex={0} aria-label={`Code excerpt from ${file}`}>
          <code>
            {tokens.map((t, i) => (
              <span key={i} className={tokenClass[t.type]}>
                {t.text}
              </span>
            ))}
          </code>
        </pre>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-muted">{caption}</figcaption>}
    </figure>
  );
}
