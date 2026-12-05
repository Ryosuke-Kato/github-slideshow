import type { FeedItem } from "../data/content";
import type { UserReactions, UserSettings } from "./storage";

function daysSince(iso: string): number {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

/**
 * Rank feed items from settings + reactions:
 * - language filter (must match a selected language when any are selected)
 * - topic preference boost
 * - liked topics/languages boost similar items
 * - disliked items are hidden; similar topics get a soft penalty
 * - recency tie-breaker
 */
export function rankFeed(
  items: FeedItem[],
  settings: UserSettings,
  reactions: UserReactions,
): FeedItem[] {
  const likedTopics = new Set<string>();
  const likedLanguages = new Set<string>();
  const dislikedTopics = new Set<string>();

  for (const item of items) {
    const r = reactions[item.id];
    if (!r) continue;
    if (r.reaction === "like") {
      likedTopics.add(item.topic);
      likedLanguages.add(item.language);
    }
    if (r.reaction === "dislike") {
      dislikedTopics.add(item.topic);
    }
  }

  const scored = items
    .filter((item) => {
      if (reactions[item.id]?.reaction === "dislike") return false;
      if (
        settings.languages.length > 0 &&
        !settings.languages.includes(item.language)
      ) {
        return false;
      }
      // Keep saved items reachable from the feed even if the topic was toggled off.
      if (
        settings.topics.length > 0 &&
        !settings.topics.includes(item.topic) &&
        !reactions[item.id]?.saved
      ) {
        return false;
      }
      return true;
    })
    .map((item) => {
      let score = 0;

      if (settings.topics.includes(item.topic)) score += 40;
      if (settings.languages.includes(item.language)) score += 20;
      if (likedTopics.has(item.topic)) score += 18;
      if (likedLanguages.has(item.language)) score += 8;
      if (dislikedTopics.has(item.topic) && !settings.topics.includes(item.topic)) {
        score -= 12;
      }
      if (reactions[item.id]?.reaction === "like") score += 6;
      if (reactions[item.id]?.saved) score += 4;

      score -= daysSince(item.publishedAt) * 1.5;

      return { item, score };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}
