/**
 * Stratified language mixer.
 * Page size P, K languages: each language gets floor(P / K) slots.
 * Remainder rotates by page index. Consecutive publishers are penalized.
 */
export function mixFeed(itemsByLanguage, languages, pageSize, page = 0) {
  const langs = languages.filter((lang) => (itemsByLanguage[lang] || []).length > 0);
  if (langs.length === 0) return [];
  const base = Math.floor(pageSize / langs.length);
  const remainder = pageSize % langs.length;
  const quotas = Object.fromEntries(langs.map((lang) => [lang, base]));
  for (let i = 0; i < remainder; i += 1) {
    const lang = langs[(page + i) % langs.length];
    quotas[lang] += 1;
  }

  const cursors = Object.fromEntries(langs.map((lang) => [lang, 0]));
  const mixed = [];
  let progressed = true;
  while (mixed.length < pageSize && progressed) {
    progressed = false;
    for (const lang of langs) {
      if (mixed.length >= pageSize) break;
      if ((cursors[lang] || 0) >= quotas[lang]) continue;
      const list = itemsByLanguage[lang] || [];
      const item = list[cursors[lang]];
      cursors[lang] += 1;
      if (!item) continue;
      mixed.push(item);
      progressed = true;
    }
  }

  // Backfill if a language ran out, still preferring unused items.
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

  return diversifyPublishers(mixed);
}

export function diversifyPublishers(items) {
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

export function countByLanguage(items) {
  const counts = {};
  for (const item of items) {
    counts[item.language] = (counts[item.language] || 0) + 1;
  }
  return counts;
}
