/**
 * Zero-GC 2D uniform spatial hash grid for fast collision resolution,
 * spawn clearance checks, and nearby interactable queries.
 */
export class SpatialHashGrid<T> {
  private readonly invCellSize: number;
  private readonly cells = new Map<number, T[]>();
  private readonly seen = new Set<T>();

  constructor(cellSize = 12) {
    this.invCellSize = 1 / Math.max(1, cellSize);
  }

  private packKey(gx: number, gz: number): number {
    return (gx + 2048) * 4096 + (gz + 2048);
  }

  public clear(): void {
    for (const bucket of this.cells.values()) {
      bucket.length = 0;
    }
  }

  public insert(x: number, z: number, item: T, radius = 0): void {
    const minGx = Math.floor((x - radius) * this.invCellSize);
    const maxGx = Math.floor((x + radius) * this.invCellSize);
    const minGz = Math.floor((z - radius) * this.invCellSize);
    const maxGz = Math.floor((z + radius) * this.invCellSize);

    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const key = this.packKey(gx, gz);
        let bucket = this.cells.get(key);
        if (!bucket) {
          bucket = [];
          this.cells.set(key, bucket);
        }
        bucket.push(item);
      }
    }
  }

  public rebuild(items: readonly T[], getBounds: (item: T) => { x: number; z: number; radius: number }): void {
    this.clear();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const b = getBounds(item);
      this.insert(b.x, b.z, item, b.radius);
    }
  }

  /**
   * Appends unique items overlapping the query AABB into `out` (after clearing `out`).
   */
  public queryInto(x: number, z: number, radius: number, out: T[]): T[] {
    out.length = 0;
    this.seen.clear();
    const minGx = Math.floor((x - radius) * this.invCellSize);
    const maxGx = Math.floor((x + radius) * this.invCellSize);
    const minGz = Math.floor((z - radius) * this.invCellSize);
    const maxGz = Math.floor((z + radius) * this.invCellSize);

    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const bucket = this.cells.get(this.packKey(gx, gz));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (!this.seen.has(item)) {
            this.seen.add(item);
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}
