import {
  canonicalizeTopic,
  canonicalizeTopics,
  itemCanonicalTopics,
  type FeedItem,
} from "../data/content";

export { canonicalizeTopic, canonicalizeTopics, itemCanonicalTopics };

/** Whether a feed item overlaps any of the selected (canonical) topics. */
export function itemMatchesSelectedTopics(item: FeedItem, selected: string[]): boolean {
  if (selected.length === 0) return true;
  const wanted = new Set(canonicalizeTopics(selected));
  return itemCanonicalTopics(item).some((topic) => wanted.has(topic));
}

export function matchedSelectedTopics(item: FeedItem, selected: string[]): string[] {
  const tags = new Set(itemCanonicalTopics(item));
  return canonicalizeTopics(selected).filter((topic) => tags.has(topic));
}
