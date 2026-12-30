import type { FeedItem } from "../data/content";

let cached: FeedItem[] | null = null;
let pending: Promise<FeedItem[]> | null = null;

/** Load the published article catalog without baking it into the JS bundle. */
export function loadFeedCatalog(): Promise<FeedItem[]> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch("/feed.json", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Feed snapshot unavailable");
        const data = (await response.json()) as { items?: FeedItem[] };
        cached = Array.isArray(data.items) ? data.items : [];
        return cached;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}
