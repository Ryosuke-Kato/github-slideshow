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

function topicMatch(item: FeedItem, topics: string[]): boolean {
  if (topics.length === 0) return true;
  const extra = (item as FeedItem & { topics?: string[] }).topics ?? [];
  return topics.includes(item.topic) || extra.some((topic) => topics.includes(topic));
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
    const wanted = [...topics, ...(topicsByLanguage[lang] ?? [])];
    const preferred = inLang.filter((item) => topicMatch(item, wanted));
    const rest = inLang.filter((item) => !topicMatch(item, wanted));
    // Keep looking in this language until its share can be filled.
    byLanguage[lang] = [...preferred, ...rest];
  }
  const active = languages.length ? languages : Object.keys(byLanguage);
  return mixFeed(byLanguage, active, pageSize);
}
