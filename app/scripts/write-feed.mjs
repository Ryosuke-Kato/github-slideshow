import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.env.CURRENTS_SNAPSHOT = "1";
const { ingestAll } = await import("../server/ingest.mjs");
const { displayImageUrl, fetchArticleDetails } = await import("../server/extract.mjs");
const { isReadableBody } = await import("../server/text.mjs");

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const items = await ingestAll();
const visible = items.filter((item) => !item.hidden);

async function enrich(item) {
  const existing = (item.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
  const needsPage = existing.length === 0 || !item.imageUrl || item.imageUrl === "/sample-article.svg";
  const details = needsPage ? await fetchArticleDetails(item.url) : null;
  const fromPage = (details?.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
  const extracted = (fromPage.length ? fromPage : existing).filter((paragraph) => isReadableBody(paragraph));
  const lead = item.lead && isReadableBody(item.lead) ? [item.lead] : [];
  const paragraphs = extracted.length ? extracted : lead;
  const imageUrl = displayImageUrl(details?.imageUrl || item.imageUrl || "") || "/sample-article.svg";
  return {
    id: item.id,
    type: "news",
    title: item.title,
    description: "",
    language: item.language,
    topic: item.topic,
    topics: item.topics || [item.topic],
    keywords: item.keywords || [],
    imageUrl,
    source: details?.publisher || item.source,
    author: (() => {
      const author = details?.author || item.author || "";
      const source = details?.publisher || item.source || "";
      const norm = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");
      return !author || norm(author) === norm(source) ? "" : author;
    })(),
    publishedAt: details?.publishedAt || item.publishedAt,
    url: item.url,
    paragraphs,
  };
}

const snapshot = [];
const concurrency = 12;
for (let i = 0; i < visible.length; i += concurrency) {
  const batch = visible.slice(i, i + concurrency);
  snapshot.push(...(await Promise.all(batch.map(enrich))));
  if (i % 60 === 0) console.log(`extracted ${Math.min(i + concurrency, visible.length)}/${visible.length}`);
}

const payload = JSON.stringify({ generatedAt: new Date().toISOString(), items: snapshot });
const out = path.join(root, "public", "feed.json");
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, payload);
await writeFile(path.join(root, "src", "data", "feedSnapshot.json"), payload);
const withText = snapshot.filter((item) => item.paragraphs.length > 0).length;
console.log(`wrote ${snapshot.length} articles, ${withText} with paragraphs`);
process.exit(0);
