import { describe, expect, it } from "vitest";
import { own } from "./own";

describe("own", () => {
  const record: Record<string, number> = { a: 1 };

  it("returns own values", () => {
    expect(own(record, "a")).toBe(1);
  });

  it("ignores inherited and missing keys", () => {
    for (const key of ["constructor", "__proto__", "toString", "hasOwnProperty", "missing"]) {
      expect(own(record, key)).toBeUndefined();
    }
  });
});
