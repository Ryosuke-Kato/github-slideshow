import type { FeedItem } from "../data/content";
import { matchedSelectedTopics } from "./topics";

/**
 * Stratified language mixer.
 * Each language gets an equal share of the page; remainder rotates from the start.
 */
export function mixFeed(
  itemsByLanguage: Record<string, FeedItem[]>,
  languages: string[],
  pageSize: number,
): FeedItem[] {
  const langs = languages.filter((lang) => (itemsByLanguage[lang] || []).length > 0);
  if (langs.length === 0) return [];
  const base = Math.floor(pageSize / langs.length);
  const remainder = pageSize % langs.length;
  const quotas: Record<string, number> = Object.fromEntries(langs.map((lang) => [lang, base]));
  for (let i = 0; i < remainder; i += 1) {
    quotas[langs[i % langs.length]] += 1;
  }

  const cursors: Record<string, number> = Object.fromEntries(langs.map((lang) => [lang, 0]));
  const mixed: FeedItem[] = [];
  let progressed = true;
  while (mixed.length < pageSize && progressed) {
    progressed = false;
    for (const lang of langs) {
      if (mixed.length >= pageSize) break;
      if ((cursors[lang] || 0) >= quotas[lang]) continue;
      const item = (itemsByLanguage[lang] || [])[cursors[lang]];
      cursors[lang] += 1;
      if (!item) continue;
      mixed.push(item);
      progressed = true;
    }
  }

  return diversifyPublishers(mixed);
}

/** Avoid consecutive cards from the same publisher when another option exists. */
export function diversifyPublishers(items: FeedItem[]): FeedItem[] {
  const next = [...items];
  for (let i = 1; i < next.length; i += 1) {
    if (next[i].source !== next[i - 1].source) continue;
    const swapAt = next.findIndex(
      (item, index) => index > i && item.source !== next[i - 1].source,
    );
    if (swapAt > i) {
      const tmp = next[i];
      next[i] = next[swapAt];
      next[swapAt] = tmp;
    }
  }
  return next;
}

/**
 * Round-robin across publishers (and topics) so one account cannot fill a language share.
 */
export function diversifyWithinLanguage(items: FeedItem[]): FeedItem[] {
  if (items.length <= 1) return items;
  const bySource = new Map<string, FeedItem[]>();
  for (const item of items) {
    const key = item.source || "unknown";
    const list = bySource.get(key) ?? [];
    list.push(item);
    bySource.set(key, list);
  }
  const queues = [...bySource.values()];
  const mixed: FeedItem[] = [];
  let progressed = true;
  while (mixed.length < items.length && progressed) {
    progressed = false;
    for (const queue of queues) {
      if (queue.length === 0) continue;
      mixed.push(queue.shift()!);
      progressed = true;
    }
  }
  return diversifyByTopic(mixed);
}

function diversifyByTopic(items: FeedItem[]): FeedItem[] {
  const next = [...items];
  for (let i = 1; i < next.length; i += 1) {
    if (next[i].topic !== next[i - 1].topic) continue;
    const swapAt = next.findIndex(
      (item, index) =>
        index > i &&
        item.topic !== next[i - 1].topic &&
        item.source !== next[i - 1].source,
    );
    if (swapAt > i) {
      const tmp = next[i];
      next[i] = next[swapAt];
      next[swapAt] = tmp;
    }
  }
  return next;
}

/** Cap how many cards one publisher can take in a page. */
export function capPerSource(items: FeedItem[], maxPerSource: number): FeedItem[] {
  if (maxPerSource <= 0) return items;
  const counts = new Map<string, number>();
  const kept: FeedItem[] = [];
  const deferred: FeedItem[] = [];
  for (const item of items) {
    const key = item.source || "unknown";
    const used = counts.get(key) ?? 0;
    if (used < maxPerSource) {
      kept.push(item);
      counts.set(key, used + 1);
    } else {
      deferred.push(item);
    }
  }
  // Fill remaining slots from deferred only if the page would otherwise shrink too far.
  return kept.length >= Math.min(items.length, maxPerSource) ? kept : [...kept, ...deferred];
}

/** 0 = common and language topic, 1 = language topic, 2 = common topic only. */
function languagePick(
  item: FeedItem,
  common: string[],
  specific: string[],
): { tier: number; topic: string } | null {
  const commonHits = matchedSelectedTopics(item, common);
  const specificHits = matchedSelectedTopics(item, specific);
  if (specific.length > 0 && commonHits.length > 0 && specificHits.length > 0) {
    return { tier: 0, topic: specificHits[0] };
  }
  if (specificHits.length > 0) return { tier: 1, topic: specificHits[0] };
  if (specific.length === 0 && (common.length === 0 || commonHits.length > 0)) {
    return { tier: 0, topic: commonHits[0] || item.topic };
  }
  if (commonHits.length > 0) return { tier: 2, topic: commonHits[0] };
  return null;
}

const FEED_POOL_CAP = 400;

type TopicStep =
  | { kind: "common"; topic: string }
  | { kind: "language"; language: string; topic: string }
  | { kind: "any" };

/** Common topics, then each language's topics, then common topics again. */
export function topicCycle(
  languages: string[],
  commonTopics: string[],
  topicsByLanguage: Record<string, string[]> = {},
): TopicStep[] {
  const steps: TopicStep[] = [];
  for (const topic of commonTopics) steps.push({ kind: "common", topic });
  for (const language of languages) {
    for (const topic of topicsByLanguage[language] ?? []) {
      steps.push({ kind: "language", language, topic });
    }
  }
  if (steps.length === 0) steps.push({ kind: "any" });
  return steps;
}

function takeMatching(
  queue: FeedItem[],
  topic: string | null,
): FeedItem | null {
  const index =
    topic == null
      ? 0
      : queue.findIndex((item) => matchedSelectedTopics(item, [topic]).length > 0);
  if (index < 0 || index >= queue.length) return null;
  const [item] = queue.splice(index, 1);
  return item ? { ...item, topic: topic || item.topic } : null;
}

/**
 * Balanced Read pool:
 * - languages stay in the order chosen in Settings
 * - each selected topic is visited in turn; a thin language or topic is not skipped
 *   in favor of a larger language or topic
 * - cycle is common topics → per-language topics → common topics again
 */
export function rankFeedPool(
  catalog: FeedItem[],
  languages: string[],
  topics: string[],
  disliked: Set<string>,
  topicsByLanguage: Record<string, string[]> = {},
  excludeIds: Set<string> = new Set(),
): FeedItem[] {
  const ranked = catalog
    .filter((item) => languages.length === 0 || languages.includes(item.language))
    .filter((item) => !disliked.has(item.id) && !excludeIds.has(item.id))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const activeLangs =
    languages.length > 0 ? languages : [...new Set(ranked.map((item) => item.language))];

  const byLanguage: Record<string, FeedItem[]> = {};
  for (const lang of activeLangs) {
    const seen = new Set<string>();
    const unique = ranked.filter((item) => {
      if (item.language !== lang) return false;
      const key = item.title.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    byLanguage[lang] = unique;
  }

  const steps = topicCycle(activeLangs, topics, topicsByLanguage);
  const mixed: FeedItem[] = [];
  let progressed = true;
  while (mixed.length < FEED_POOL_CAP && progressed) {
    progressed = false;
    for (const step of steps) {
      if (mixed.length >= FEED_POOL_CAP) break;
      if (step.kind === "language") {
        const item = takeMatching(byLanguage[step.language] ?? [], step.topic);
        if (!item) continue;
        mixed.push(item);
        progressed = true;
        continue;
      }
      const topic = step.kind === "common" ? step.topic : null;
      for (const lang of activeLangs) {
        if (mixed.length >= FEED_POOL_CAP) break;
        const item = takeMatching(byLanguage[lang] ?? [], topic);
        if (!item) continue;
        mixed.push(item);
        progressed = true;
      }
    }
  }
  return mixed;
}

export function selectFeed(
  catalog: FeedItem[],
  languages: string[],
  topics: string[],
  disliked: Set<string>,
  pageSize: number,
  topicsByLanguage: Record<string, string[]> = {},
  page = 0,
  excludeIds: Set<string> = new Set(),
): FeedItem[] {
  const pool = rankFeedPool(catalog, languages, topics, disliked, topicsByLanguage, excludeIds);
  const start = excludeIds.size > 0 ? 0 : Math.max(0, page) * pageSize;
  return pool.slice(start, start + pageSize);
}

export function selectFeedPage(
  catalog: FeedItem[],
  languages: string[],
  topics: string[],
  disliked: Set<string>,
  pageSize: number,
  topicsByLanguage: Record<string, string[]> = {},
  page = 0,
  excludeIds: Set<string> = new Set(),
): { items: FeedItem[]; hasMore: boolean } {
  const pool = rankFeedPool(catalog, languages, topics, disliked, topicsByLanguage, excludeIds);
  const start = excludeIds.size > 0 ? 0 : Math.max(0, page) * pageSize;
  const items = pool.slice(start, start + pageSize);
  return { items, hasMore: start + pageSize < pool.length };
}

/** Target listed Shorts depth: up to `perCell` videos per language × topic. */
export const WATCH_PER_LANGUAGE_TOPIC = 20;

/**
 * Watch feed mixer: fill up to 20 cards for each active language × topic cell,
 * then round-robin so languages and topics stay balanced in the listed grid.
 */
export function selectVideoFeed(
  catalog: FeedItem[],
  languages: string[],
  topics: string[],
  disliked: Set<string>,
  topicsByLanguage: Record<string, string[]> = {},
  perCell = WATCH_PER_LANGUAGE_TOPIC,
): FeedItem[] {
  const ranked = catalog
    .filter((item) => item.type === "video")
    .filter((item) => languages.length === 0 || languages.includes(item.language))
    .filter((item) => !disliked.has(item.id))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const activeLangs =
    languages.length > 0 ? languages : [...new Set(ranked.map((item) => item.language))];

  type CellKey = string;
  const cells = new Map<CellKey, FeedItem[]>();
  const cellOrder: CellKey[] = [];
  const usedIds = new Set<string>();

  for (const lang of activeLangs) {
    const specific = topicsByLanguage[lang] ?? [];
    const wantedTopics =
      specific.length > 0 || topics.length > 0
        ? [...new Set([...topics, ...specific])]
        : [];
    const inLang = ranked.filter((item) => item.language === lang);
    const topicList =
      wantedTopics.length > 0
        ? wantedTopics
        : [...new Set(inLang.map((item) => item.topic).filter(Boolean))];

    for (const topic of topicList) {
      const key = `${lang}::${topic}`;
      const bucket: FeedItem[] = [];
      for (const item of inLang) {
        if (bucket.length >= perCell) break;
        if (usedIds.has(item.id)) continue;
        const pick = languagePick(item, topics, specific);
        if (!pick) continue;
        const tags = new Set([item.topic, ...(item.topics ?? []), pick.topic]);
        if (!tags.has(topic) && matchedSelectedTopics(item, [topic]).length === 0) continue;
        bucket.push({ ...item, topic });
        usedIds.add(item.id);
      }
      if (bucket.length === 0) continue;
      cells.set(key, diversifyWithinLanguage(bucket));
      cellOrder.push(key);
    }
  }

  if (cellOrder.length === 0) {
    // Fall back to language-balanced page when topic cells are empty.
    return selectFeed(catalog, languages, topics, disliked, Math.max(perCell, 24), topicsByLanguage);
  }

  const queues = cellOrder.map((key) => [...(cells.get(key) ?? [])]);
  const mixed: FeedItem[] = [];
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const queue of queues) {
      if (queue.length === 0) continue;
      mixed.push(queue.shift()!);
      progressed = true;
    }
  }
  return diversifyPublishers(mixed);
}
