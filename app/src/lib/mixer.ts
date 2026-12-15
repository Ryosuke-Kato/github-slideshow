import type { FeedItem } from "../data/content";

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

  return mixed;
}

function matchedTopics(item: FeedItem, topics: string[]): string[] {
  const tags = new Set([item.topic, ...(item.topics ?? [])]);
  return topics.filter((topic) => tags.has(topic));
}

/** 0 = common and language topic, 1 = language topic, 2 = common topic only. */
function languagePick(
  item: FeedItem,
  common: string[],
  specific: string[],
): { tier: number; topic: string } | null {
  const commonHits = matchedTopics(item, common);
  const specificHits = matchedTopics(item, specific);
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

export function selectFeed(
  catalog: FeedItem[],
  languages: string[],
  topics: string[],
  disliked: Set<string>,
  pageSize: number,
  topicsByLanguage: Record<string, string[]> = {},
): FeedItem[] {
  const byLanguage: Record<string, FeedItem[]> = {};
  for (const lang of languages) byLanguage[lang] = [];
  const ranked = catalog
    .filter((item) => languages.length === 0 || languages.includes(item.language))
    .filter((item) => !disliked.has(item.id))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  for (const lang of languages.length ? languages : [...new Set(ranked.map((item) => item.language))]) {
    const inLang = ranked.filter((item) => item.language === lang);
    const specific = topicsByLanguage[lang] ?? [];
    const picked = inLang.flatMap((item) => {
      const pick = languagePick(item, topics, specific);
      return pick ? [{ item: { ...item, topic: pick.topic }, tier: pick.tier }] : [];
    });
    picked.sort((a, b) => a.tier - b.tier || Date.parse(b.item.publishedAt) - Date.parse(a.item.publishedAt));
    const seen = new Set<string>();
    byLanguage[lang] = picked.flatMap((entry) => {
      const key = entry.item.title.trim().toLowerCase();
      if (seen.has(key)) return [];
      seen.add(key);
      return [entry.item];
    });
  }
  const active = languages.length ? languages : Object.keys(byLanguage);
  return mixFeed(byLanguage, active, pageSize);
}
