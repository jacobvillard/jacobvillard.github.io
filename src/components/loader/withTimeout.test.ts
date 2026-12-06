import { afterEach, describe, expect, it, vi } from "vitest";
import { TimeoutError, withTimeout } from "./useAsyncWithTimeout";

describe("withTimeout", () => {
  afterEach(() => vi.useRealTimers());

  it("resolves when work completes before its deadline", async () => {
    vi.useFakeTimers();
    const promise = withTimeout(async () => "ready", 100);
    await expect(promise).resolves.toBe("ready");
  });

  it("rejects with TimeoutError and aborts work at its deadline", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const promise = withTimeout((receivedSignal) => {
      signal = receivedSignal;
      return new Promise<never>(() => undefined);
    }, 100);
    const assertion = expect(promise).rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
    expect(signal?.aborted).toBe(true);
  });

  it("propagates outer cancellation and aborts its internal signal", async () => {
    const outer = new AbortController();
    let signal: AbortSignal | undefined;
    const promise = withTimeout(
      (receivedSignal) => {
        signal = receivedSignal;
        return new Promise<never>(() => undefined);
      },
      1000,
      outer.signal,
    );
    await Promise.resolve();
    outer.abort();
    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(signal?.aborted).toBe(true);
  });
});
