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

  return diversifyPublishers(mixed);
}

/** Avoid consecutive cards from the same publisher when another option exists. */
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

/**
 * Round-robin across publishers (and topics) so one account cannot fill a language share.
 */
export function diversifyWithinLanguage(items) {
  if (items.length <= 1) return items;
  const bySource = new Map();
  for (const item of items) {
    const key = item.source || "unknown";
    const list = bySource.get(key) ?? [];
    list.push(item);
    bySource.set(key, list);
  }
  const queues = [...bySource.values()];
  const mixed = [];
  let progressed = true;
  while (mixed.length < items.length && progressed) {
    progressed = false;
    for (const queue of queues) {
      if (queue.length === 0) continue;
      mixed.push(queue.shift());
      progressed = true;
    }
  }
  return diversifyByTopic(mixed);
}

function diversifyByTopic(items) {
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
export function capPerSource(items, maxPerSource) {
  if (maxPerSource <= 0) return items;
  const counts = new Map();
  const kept = [];
  const deferred = [];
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
  return kept.length >= Math.min(items.length, maxPerSource) ? kept : [...kept, ...deferred];
}

export function countByLanguage(items) {
  const counts = {};
  for (const item of items) {
    counts[item.language] = (counts[item.language] || 0) + 1;
  }
  return counts;
}

function itemTopics(item) {
  return new Set([item.topic, ...(item.topics || [])].filter(Boolean));
}

function topicCycle(languages, commonTopics, topicsByLanguage) {
  const steps = [];
  for (const topic of commonTopics) steps.push({ kind: "common", topic });
  for (const language of languages) {
    const extra = Array.isArray(topicsByLanguage[language]) ? topicsByLanguage[language] : [];
    for (const topic of extra) steps.push({ kind: "language", language, topic });
  }
  if (steps.length === 0) steps.push({ kind: "any" });
  return steps;
}

function takeMatching(queue, topic) {
  const index =
    topic == null ? 0 : queue.findIndex((item) => itemTopics(item).has(topic));
  if (index < 0 || index >= queue.length) return null;
  const [item] = queue.splice(index, 1);
  return item ? { ...item, topic: topic || item.topic } : null;
}

/** Same Read rotation as the client: language order, then topic cycle, no skips. */
export function rankFeedPool(
  catalog,
  languages,
  topics,
  topicsByLanguage = {},
  poolCap = 400,
) {
  const activeLangs =
    languages.length > 0 ? languages : [...new Set(catalog.map((item) => item.language))];
  const byLanguage = {};
  for (const lang of activeLangs) {
    const seen = new Set();
    byLanguage[lang] = catalog.filter((item) => {
      if (item.language !== lang) return false;
      const key = String(item.title || "")
        .trim()
        .toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  const steps = topicCycle(activeLangs, topics, topicsByLanguage);
  const mixed = [];
  let progressed = true;
  while (mixed.length < poolCap && progressed) {
    progressed = false;
    for (const step of steps) {
      if (mixed.length >= poolCap) break;
      if (step.kind === "language") {
        const item = takeMatching(byLanguage[step.language] || [], step.topic);
        if (!item) continue;
        mixed.push(item);
        progressed = true;
        continue;
      }
      const topic = step.kind === "common" ? step.topic : null;
      for (const lang of activeLangs) {
        if (mixed.length >= poolCap) break;
        const item = takeMatching(byLanguage[lang] || [], topic);
        if (!item) continue;
        mixed.push(item);
        progressed = true;
      }
    }
  }
  return mixed;
}
