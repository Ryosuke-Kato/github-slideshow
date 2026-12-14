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

  if (mixed.length < pageSize) {
    const seen = new Set(mixed.map((item) => item.id));
    for (const lang of langs) {
      for (const item of itemsByLanguage[lang] || []) {
        if (mixed.length >= pageSize) break;
        if (seen.has(item.id)) continue;
        mixed.push(item);
        seen.add(item.id);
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
): FeedItem[] {
  const byLanguage: Record<string, FeedItem[]> = {};
  for (const lang of languages) byLanguage[lang] = [];
  const ranked = catalog
    .filter((item) => languages.length === 0 || languages.includes(item.language))
    .filter((item) => {
      if (topics.length === 0) return true;
      const itemTopics = item.keywords ? [item.topic, ...(item as FeedItem & { topics?: string[] }).topics ?? []] : [item.topic];
      return itemTopics.some((topic) => topics.includes(topic)) || topics.includes(item.topic);
    })
    .filter((item) => !disliked.has(item.id))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  for (const item of ranked) {
    if (!byLanguage[item.language]) byLanguage[item.language] = [];
    byLanguage[item.language].push(item);
  }
  const active = languages.length ? languages : Object.keys(byLanguage);
  return mixFeed(byLanguage, active, pageSize);
}
