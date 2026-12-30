/**
 * Read KPI: every non-English language × topic cell needs at least 20 articles.
 * English coverage is out of scope for this check.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(await readFile(path.join(root, "src/data/feedSnapshot.json"), "utf8"));
const items = (snapshot.items ?? []).filter((item) => item.type === "news" || !item.type);

const LANGUAGES = [
  "Français",
  "简体中文",
  "繁體中文",
  "Español",
  "日本語",
  "Deutsch",
  "Italiano",
  "Português",
  "Türkçe",
  "Tiếng Việt",
  "Русский",
  "한국어",
];

const TOPICS = [
  "Politics",
  "Law",
  "Business",
  "Economy",
  "Finance",
  "Real Estate",
  "International Trade",
  "Startups",
  "Engineering - IT",
  "Science",
  "Space",
  "Environment",
  "Weather",
  "Automotive",
  "Sports",
  "Entertainment",
  "Gaming",
  "Health",
  "Culture",
  "Fashion",
  "Food",
  "Travel",
  "Education",
  "History",
  "Art",
  "Design",
  "Architecture",
  "Human Rights",
];

const KPI = 20;
const counts = new Map();
for (const item of items) {
  if (!LANGUAGES.includes(item.language)) continue;
  const tags = new Set([item.topic, ...(item.topics || [])].filter(Boolean));
  for (const topic of tags) {
    const key = `${item.language}|${topic}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
}

const short = [];
for (const lang of LANGUAGES) {
  for (const topic of TOPICS) {
    const n = counts.get(`${lang}|${topic}`) || 0;
    if (n < KPI) short.push(`${lang}|${topic}=${n}`);
  }
}

assert.equal(
  short.length,
  0,
  `non-English feed coverage below ${KPI}: ${short.join(", ")}`,
);
console.log(
  `feed coverage ok: ${LANGUAGES.length * TOPICS.length}/${LANGUAGES.length * TOPICS.length} non-English cells ≥${KPI}; catalog ${items.length}`,
);
