/** A run of CV text, bold or plain. */
export interface TextRun {
  text: string;
  strong: boolean;
}

/** Splits `**bold**` markers into runs. Unmatched markers are kept as literal text. */
export function emphasis(source: string): TextRun[] {
  const runs: TextRun[] = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) runs.push({ text: source.slice(last, index), strong: false });
    runs.push({ text: match[1], strong: true });
    last = index + match[0].length;
  }
  if (last < source.length) runs.push({ text: source.slice(last), strong: false });
  return runs;
}
