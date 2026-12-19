/**
 * Generic fair Shuffle Bag for any course question/scenario deck.
 * Guarantees zero back-to-back repeats across reshuffles.
 */
export class GenericShuffleBag<T> {
  private queue: T[] = [];
  private lastItem: T | null = null;
  private readonly items: T[];

  constructor(items: T[]) {
    this.items = [...items];
  }

  public reset(): void {
    this.queue = [];
    this.lastItem = null;
  }

  public next(): T {
    if (this.queue.length === 0) {
      this.refill();
    }
    const item = this.queue.pop()!;
    this.lastItem = item;
    return item;
  }

  private refill(): void {
    const bag = [...this.items];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (this.lastItem !== null && bag.length > 1 && bag[bag.length - 1] === this.lastItem) {
      const swapIdx = Math.floor(Math.random() * (bag.length - 1));
      [bag[bag.length - 1], bag[swapIdx]] = [bag[swapIdx], bag[bag.length - 1]];
    }
    this.queue = bag;
  }
}
