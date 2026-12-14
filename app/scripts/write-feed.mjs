import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.env.CURRENTS_SNAPSHOT = "1";
const { ingestAll } = await import("../server/ingest.mjs");

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// Snapshot uses the first ingest pass so a static host can publish without waiting on the embedding model.
const items = await ingestAll();
const snapshot = items
  .filter((item) => !item.hidden)
  .map((item) => ({
    id: item.id,
    type: "news",
    title: item.title,
    description: "",
    language: item.language,
    topic: item.topic,
    topics: item.topics || [item.topic],
    keywords: item.keywords || [],
    imageUrl: item.imageUrl,
    source: item.source,
    publishedAt: item.publishedAt,
    url: item.url,
  }));

const payload = JSON.stringify({ generatedAt: new Date().toISOString(), items: snapshot });
const out = path.join(root, "public", "feed.json");
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, payload);
await writeFile(path.join(root, "src", "data", "feedSnapshot.json"), payload);
console.log(`wrote ${snapshot.length} articles to public/feed.json and src/data/feedSnapshot.json`);
process.exit(0);
