/** A small generic binary min-heap used by the A* open set. */
export class MinHeap<T> {
  private readonly items: T[] = [];

  /** Creates a heap ordered by `compare`, where negative means lower priority. */
  public constructor(private readonly compare: (a: T, b: T) => number) {}

  /** Number of values currently held by the heap. */
  public get size(): number {
    return this.items.length;
  }

  /** Returns the lowest value without removing it. */
  public peek(): T | undefined {
    return this.items[0];
  }

  /** Inserts a value in O(log n) time. */
  public push(value: T): void {
    this.items.push(value);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.compare(this.items[index], this.items[parent]) >= 0) break;
      [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
      index = parent;
    }
  }

  /** Removes and returns the lowest value in O(log n) time. */
  public pop(): T | undefined {
    const first = this.items[0];
    const last = this.items.pop();
    if (first === undefined) return undefined;
    if (last !== undefined && this.items.length > 0) {
      this.items[0] = last;
      let index = 0;
      for (;;) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if (left < this.items.length && this.compare(this.items[left], this.items[smallest]) < 0) smallest = left;
        if (right < this.items.length && this.compare(this.items[right], this.items[smallest]) < 0) smallest = right;
        if (smallest === index) break;
        [this.items[index], this.items[smallest]] = [this.items[smallest], this.items[index]];
        index = smallest;
      }
    }
    return first;
  }

  /** Removes every value from the heap. */
  public clear(): void {
    this.items.length = 0;
  }
}
