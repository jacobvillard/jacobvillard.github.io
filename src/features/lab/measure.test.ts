import { describe, expect, it } from "vitest";
import { formatMs, medianTime } from "./measure";

/** A fake clock that, like Chrome's performance.now(), only moves in 0.1 ms steps. */
function coarseClock() {
  let real = 0;
  return {
    advance: (ms: number) => (real += ms),
    now: () => Math.floor(real / 0.1) * 0.1,
  };
}

describe("medianTime", () => {
  it("measures a 4 µs function correctly despite a 100 µs timer resolution", () => {
    const clock = coarseClock();
    const ms = medianTime(() => clock.advance(0.004), { now: clock.now });
    expect(ms * 1000).toBeGreaterThan(3.8);
    expect(ms * 1000).toBeLessThan(4.2);
  });

  it("does not run a slow function more than once per sample", () => {
    const clock = coarseClock();
    let calls = 0;
    medianTime(
      () => {
        calls++;
        clock.advance(5);
      },
      { now: clock.now, samples: 3 },
    );
    expect(calls).toBe(1 + 3); // one calibration run, then one run per sample
  });
});

describe("formatMs", () => {
  it("never shows a fake 0", () => {
    expect(formatMs(0)).toBe("< timer resolution");
  });
  it("uses µs below 0.1 ms and ms above", () => {
    expect(formatMs(0.0042)).toBe("4.2 µs");
    expect(formatMs(0.05)).toBe("50 µs");
    expect(formatMs(1.234)).toBe("1.23 ms");
    expect(formatMs(12.34)).toBe("12.3 ms");
  });
});
