/**
 * Watch KPI: catalog depth of ≥20 Shorts per language × topic when coverage exists.
 * English must clear every topic; every learning language must clear Politics.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(await readFile(path.join(root, "src/data/videoSnapshot.json"), "utf8"));
const items = (snapshot.items ?? []).filter((item) => item.type === "video");

const LANGUAGES = [
  "English",
  "Français",
  "Simplified Chinese",
  "Traditional Chinese",
  "Español",
  "日本語",
  "Deutsch",
  "Italiano",
  "Português",
  "Turkish",
  "Vietnamese",
  "Russian",
  "Korean",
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
  const tags = new Set([item.topic, ...(item.topics || [])]);
  for (const topic of tags) {
    const key = `${item.language}|${topic}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
}

function cell(lang, topic) {
  return counts.get(`${lang}|${topic}`) || 0;
}

assert.ok(items.length >= 5000, `catalog too thin: ${items.length}`);

for (const topic of TOPICS) {
  assert.ok(
    cell("English", topic) >= KPI,
    `English|${topic} below KPI: ${cell("English", topic)}`,
  );
}

for (const lang of LANGUAGES) {
  assert.ok(
    cell(lang, "Politics") >= KPI,
    `${lang}|Politics below KPI: ${cell(lang, "Politics")}`,
  );
}

let ok = 0;
let empty = 0;
for (const lang of LANGUAGES) {
  for (const topic of TOPICS) {
    const n = cell(lang, topic);
    if (n >= KPI) ok += 1;
    if (n === 0) empty += 1;
  }
}
const total = LANGUAGES.length * TOPICS.length;
console.log(
  `watch KPI: ${ok}/${total} cells ≥${KPI}; empty ${empty}; catalog ${items.length}; English 28/28 Politics ${LANGUAGES.length}/${LANGUAGES.length}`,
);
assert.equal(empty, 0, `expected no empty language×topic cells, got ${empty}`);
assert.ok(ok >= 200, `expected broad KPI coverage, got ${ok}/${total}`);
console.log("watch KPI ok");
