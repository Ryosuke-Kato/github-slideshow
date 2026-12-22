/**
 * Regression: Read load-more must return the next unseen articles.
 * excludeIds already drop the cards on screen, so the next page starts at 0.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rankFeedPool, selectFeedPage } from "../src/lib/mixer.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(await readFile(path.join(root, "src/data/feedSnapshot.json"), "utf8"));
const catalog = snapshot.items ?? [];
const languages = ["English", "Français", "简体中文"];
const topics = ["Politics", "Engineering - IT"];
const disliked = new Set();
const pageSize = 20;

const pool = rankFeedPool(catalog, languages, topics, disliked, {});
assert.ok(pool.length > 60, `expected a deep pool, got ${pool.length}`);

const page0 = selectFeedPage(catalog, languages, topics, disliked, pageSize, {}, 0);
assert.equal(page0.items.length, 20);
assert.equal(page0.hasMore, true);

const shown = new Set(page0.items.map((item) => item.id));
const skipped = selectFeedPage(catalog, languages, topics, disliked, pageSize, {}, 1, shown);
const next = selectFeedPage(catalog, languages, topics, disliked, pageSize, {}, 0, shown);

assert.equal(next.items.length, 20);
assert.equal(next.items.some((item) => shown.has(item.id)), false);
assert.deepEqual(
  next.items.map((item) => item.id),
  skipped.items.map((item) => item.id),
  "page index must be ignored once excludeIds are present",
);

const expectedNext = rankFeedPool(catalog, languages, topics, disliked, {}, shown).slice(0, 20);
assert.deepEqual(
  next.items.map((item) => item.id),
  expectedNext.map((item) => item.id),
);

let seen = [...page0.items];
for (let i = 0; i < 4; i += 1) {
  const exclude = new Set(seen.map((item) => item.id));
  const page = selectFeedPage(catalog, languages, topics, disliked, pageSize, {}, 0, exclude);
  assert.ok(page.items.length > 0, `load ${i + 1} returned no articles`);
  for (const item of page.items) {
    assert.equal(exclude.has(item.id), false);
  }
  seen = [...seen, ...page.items];
}
assert.equal(new Set(seen.map((item) => item.id)).size, seen.length);
assert.ok(seen.length >= 100, `expected endless paging past 100, got ${seen.length}`);

console.log("feed paging ok", { pool: pool.length, shown: seen.length });
