interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 90_000; // 90 seconds

class CoalescedCache<T> {
  private entry: CacheEntry<T> | null = null;
  private inFlight: Promise<T> | null = null;

  async getOrLoad(loader: () => Promise<T>, ttlMs = DEFAULT_TTL_MS): Promise<T> {
    const now = Date.now();
    if (this.entry && this.entry.expiresAt > now) {
      return this.entry.data;
    }

    if (this.inFlight) {
      return this.inFlight;
    }

    this.inFlight = loader()
      .then((data) => {
        this.entry = { data, expiresAt: Date.now() + ttlMs };
        return data;
      })
      .finally(() => {
        this.inFlight = null;
      });

    return this.inFlight;
  }

  invalidate(): void {
    this.entry = null;
  }
}

export const menuCache = new CoalescedCache<unknown>();
export const settingsCache = new CoalescedCache<unknown>();

export const PUBLIC_CDN_CACHE_HEADER =
  'public, max-age=30, s-maxage=120, stale-while-revalidate=300';
