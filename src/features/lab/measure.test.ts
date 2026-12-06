import { describe, expect, it } from "vitest";
import { formatMs } from "./measure";

describe("formatMs", () => {
  it("never shows a fake 0 for runs below the browser's timer resolution", () => {
    expect(formatMs(0)).toBe("< timer resolution");
  });
  it("uses µs below 0.1 ms and ms above", () => {
    expect(formatMs(0.005)).toBe("5 µs");
    expect(formatMs(1.234)).toBe("1.23 ms");
    expect(formatMs(12.34)).toBe("12.3 ms");
  });
});
