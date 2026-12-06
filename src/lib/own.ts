/**
 * Reads `record[key]` only if `key` is the record's own property.
 *
 * Use it whenever a URL segment or user input indexes a plain object: a bare
 * `record[key]` returns inherited members for keys like "constructor" or
 * "__proto__", which crashed routes such as /notes/constructor.
 */
export function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
}
