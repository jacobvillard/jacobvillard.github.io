/** Error raised when an async operation exceeds its allotted time. */
export class TimeoutError extends Error {
  constructor(message = "The operation timed out.") {
    super(message);
    this.name = "TimeoutError";
  }
}

/**
 * Runs an abort-aware operation and rejects on timeout or outer cancellation.
 * The signal supplied to `run` is always aborted before this promise settles
 * because of a timeout or outer cancellation.
 */
export function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number, outerSignal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let removeOuterListener: (() => void) | undefined;

  return new Promise<T>((resolve, reject) => {
    const cleanup = () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      removeOuterListener?.();
    };
    const fail = (error: unknown) => {
      cleanup();
      reject(error);
    };
    const abortFromOuter = () => {
      controller.abort(outerSignal?.reason);
      fail(outerSignal?.reason ?? new DOMException("Operation aborted.", "AbortError"));
    };
    if (outerSignal?.aborted) {
      abortFromOuter();
      return;
    }
    removeOuterListener = outerSignal ? () => outerSignal.removeEventListener("abort", abortFromOuter) : undefined;
    outerSignal?.addEventListener("abort", abortFromOuter, { once: true });
    timeoutId = setTimeout(() => {
      const error = new TimeoutError(`The operation timed out after ${ms}ms.`);
      controller.abort(error);
      fail(error);
    }, ms);
    Promise.resolve()
      .then(() => run(controller.signal))
      .then(
        (value) => {
          cleanup();
          resolve(value);
        },
        (error) => fail(error),
      );
  });
}
