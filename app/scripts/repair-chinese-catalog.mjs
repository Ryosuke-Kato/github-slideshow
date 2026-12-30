import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { displayImageUrl, fetchArticleDetails } from "../server/extract.mjs";
import { canonicalUrl, isChallengeText, isReadableBody } from "../server/text.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = [path.join(root, "public", "feed.json"), path.join(root, "src", "data", "feedSnapshot.json")];
const payload = JSON.parse(await readFile(files[0], "utf8"));
const items = Array.isArray(payload.items) ? payload.items : [];

function needsRepair(item) {
  if (item.language !== "简体中文" && item.language !== "繁體中文") return false;
  const paragraphs = item.paragraphs || [];
  const challenged = paragraphs.some((paragraph) => isChallengeText(paragraph));
  const empty = !paragraphs.some((paragraph) => isReadableBody(paragraph));
  const sample = !item.imageUrl || String(item.imageUrl).includes("sample-article");
  const redirected = String(item.url || "").includes("go.rss.sina.com.cn");
  const httpImage = String(item.imageUrl || "").startsWith("http://");
  const chromeImage = /people\.com\.cn\/img\/|counter\.people\.cn|\/c\.gif/i.test(String(item.imageUrl || ""));
  return challenged || empty || sample || redirected || httpImage || chromeImage;
}

const pending = items.filter(needsRepair);
let repaired = 0;
const concurrency = 6;
for (let i = 0; i < pending.length; i += concurrency) {
  const batch = pending.slice(i, i + concurrency);
  await Promise.all(
    batch.map(async (item) => {
      const url = canonicalUrl(item.url) || item.url;
      item.url = url;
      const existing = (item.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
      try {
        const details = await fetchArticleDetails(url);
        const paragraphs = (details?.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
        if (paragraphs.length) item.paragraphs = paragraphs;
        else item.paragraphs = existing;
        const nextImage = displayImageUrl(details?.imageUrl || item.imageUrl || "");
        item.imageUrl =
          !nextImage || /people\.com\.cn\/img\/|counter\.people\.cn|\/c\.gif/i.test(nextImage)
            ? "/sample-article.svg"
            : nextImage;
        if (details?.author && !item.author) item.author = details.author;
        repaired += 1;
      } catch {
        item.paragraphs = existing;
        if (item.imageUrl) item.imageUrl = displayImageUrl(item.imageUrl) || item.imageUrl;
      }
    }),
  );
  if (i === 0 || (i / concurrency) % 20 === 0) {
    console.log(`repair ${Math.min(i + concurrency, pending.length)}/${pending.length}`);
  }
}

const next = JSON.stringify({ ...payload, generatedAt: new Date().toISOString(), items });
for (const file of files) await writeFile(file, next);
console.log(`repaired ${repaired} of ${pending.length} Chinese articles`);
