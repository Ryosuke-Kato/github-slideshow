/**
 * Regression: Watch must not let one Spanish publisher flood a mixed page.
 * Mirrors client selectFeed diversification + caps without importing .ts.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  diversifyPublishers,
  diversifyWithinLanguage,
  capPerSource,
  mixFeed,
  countByLanguage,
} from "../server/mixer.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(await readFile(path.join(root, "src/data/videoSnapshot.json"), "utf8"));
const catalog = snapshot.items ?? [];

function selectFeed(catalog, languages, topics, pageSize) {
  const byLanguage = Object.fromEntries(languages.map((lang) => [lang, []]));
  const ranked = catalog
    .filter((item) => languages.includes(item.language))
    .filter((item) => topics.length === 0 || topics.includes(item.topic) || (item.topics || []).some((t) => topics.includes(t)))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const perLangQuota = Math.max(1, Math.ceil(pageSize / Math.max(1, languages.length)));

  for (const lang of languages) {
    const inLang = ranked.filter((item) => item.language === lang);
    const sourceCount = new Set(inLang.map((item) => item.source || "unknown")).size;
    const maxPerSource =
      sourceCount <= 1
        ? perLangQuota
        : Math.max(2, Math.ceil(perLangQuota / Math.min(3, sourceCount)));
    byLanguage[lang] = diversifyWithinLanguage(capPerSource(inLang, maxPerSource));
  }

  const mixed = mixFeed(byLanguage, languages, pageSize, 0);
  const globalCap = Math.max(perLangQuota, Math.ceil(pageSize / Math.max(4, languages.length + 1)));
  return diversifyPublishers(capPerSource(mixed, globalCap));
}

const langs = ["English", "Français", "Español"];
const feed = selectFeed(catalog, langs, [], 24);
const byLang = countByLanguage(feed);
const bySource = {};
const byTopic = {};
for (const item of feed) {
  bySource[item.source] = (bySource[item.source] || 0) + 1;
  byTopic[item.topic] = (byTopic[item.topic] || 0) + 1;
}

assert.equal(feed.length, 24, `expected 24 cards, got ${feed.length}`);
for (const lang of langs) {
  assert.ok((byLang[lang] || 0) >= 6, `${lang} under-represented: ${JSON.stringify(byLang)}`);
  assert.ok((byLang[lang] || 0) <= 10, `${lang} over-represented: ${JSON.stringify(byLang)}`);
}
for (const [source, count] of Object.entries(bySource)) {
  assert.ok(count <= 8, `${source} flooded page with ${count}`);
}
const esSources = feed.filter((item) => item.language === "Español").map((item) => item.source);
assert.ok(new Set(esSources).size >= 2, `Español still sole-source: ${esSources.join(", ")}`);
assert.ok(
  Object.keys(byTopic).length >= 2,
  `topics not diversified: ${JSON.stringify(byTopic)}`,
);

// Synthetic sole-account flood: many EL PAÍS + few others must still share Español slots.
const flooded = [];
for (let i = 0; i < 20; i += 1) {
  flooded.push({
    id: `ep-${i}`,
    language: "Español",
    source: "EL PAÍS",
    topic: "Culture - Fashion",
    title: `elpais ${i}`,
    publishedAt: new Date(Date.now() - i * 1000).toISOString(),
  });
}
for (let i = 0; i < 4; i += 1) {
  flooded.push({
    id: `sx-${i}`,
    language: "Español",
    source: "laSexta Noticias",
    topic: "Politics",
    title: `lasexta ${i}`,
    publishedAt: new Date(Date.now() - i * 1000).toISOString(),
  });
  flooded.push({
    id: `en-${i}`,
    language: "English",
    source: "CNN",
    topic: "Politics",
    title: `cnn ${i}`,
    publishedAt: new Date(Date.now() - i * 1000).toISOString(),
  });
  flooded.push({
    id: `fr-${i}`,
    language: "Français",
    source: "France 24",
    topic: "Politics",
    title: `f24 ${i}`,
    publishedAt: new Date(Date.now() - i * 1000).toISOString(),
  });
}
const antiFlood = selectFeed(flooded, langs, [], 24);
const esOnPage = antiFlood.filter((item) => item.language === "Español");
const epCount = esOnPage.filter((item) => item.source === "EL PAÍS").length;
assert.ok(epCount <= 4, `EL PAÍS still floods Español share: ${epCount}/${esOnPage.length}`);
assert.ok(
  esOnPage.some((item) => item.source === "laSexta Noticias"),
  "secondary Spanish source missing from page",
);

console.log("mixer balance ok", { byLang, bySource, byTopic, epCount });
