/**
 * Read feed must keep language order and rotate selected topics:
 * common topics, then per-language topics, then common topics again.
 * A thin language or topic must not be skipped for a larger one.
 */
import assert from "node:assert/strict";
import { rankFeedPool, topicCycle } from "../src/lib/mixer.ts";

function article(id, language, topic, source = language) {
  return {
    id,
    type: "news",
    title: `${language} ${topic} ${id}`,
    description: "",
    language,
    topic,
    topics: [topic],
    keywords: [],
    imageUrl: "",
    source,
    publishedAt: new Date(Date.now() - Number(id.replace(/\D/g, "") || 0) * 1000).toISOString(),
    url: `https://example.com/${id}`,
  };
}

const languages = ["English", "繁體中文", "Français"];
const common = ["Politics", "Food"];
const byLang = { English: ["Science"], Français: ["Sports"] };

assert.deepEqual(
  topicCycle(languages, common, byLang).map((step) =>
    step.kind === "common" ? step.topic : step.kind === "language" ? `${step.language}:${step.topic}` : "any",
  ),
  ["Politics", "Food", "English:Science", "Français:Sports"],
);

const catalog = [];
for (const language of languages) {
  for (const topic of ["Politics", "Food", "Science", "Sports", "Culture"]) {
    for (let i = 0; i < 4; i += 1) {
      catalog.push(article(`${language}-${topic}-${i}`, language, topic));
    }
  }
}
// Flood English Politics so a skip-to-major mixer would hide the other languages.
for (let i = 0; i < 30; i += 1) {
  catalog.push(article(`en-politics-flood-${i}`, "English", "Politics", "Flood"));
}

const pool = rankFeedPool(catalog, languages, common, new Set(), byLang);
const first = pool.slice(0, 9);
assert.deepEqual(
  first.map((item) => `${item.language}|${item.topic}`),
  [
    "English|Politics",
    "繁體中文|Politics",
    "Français|Politics",
    "English|Food",
    "繁體中文|Food",
    "Français|Food",
    "English|Science",
    "Français|Sports",
    "English|Politics",
  ],
);

const langs = new Set(pool.slice(0, 12).map((item) => item.language));
assert.ok(langs.has("繁體中文"), "Traditional Chinese missing from the opening feed");
assert.ok(
  pool.slice(0, 12).some((item) => item.topic === "Food"),
  "minor selected topic Food was skipped",
);

console.log("feed balance ok", { pool: pool.length, opening: first.map((item) => item.language) });
