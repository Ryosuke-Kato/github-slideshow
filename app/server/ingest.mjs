import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Parser from "rss-parser";
import { franc } from "franc-min";
import {
  canonicalUrl,
  classifyTopics,
  cleanHeadline,
  decodeEntities,
  extractKeywordsFallback,
  isSafeHttpUrl,
  matchesExpectedLanguage,
  cosine,
} from "./text.mjs";
import { embedItem, extractKeywords } from "./keywords.mjs";
import { paragraphsFromHtml } from "./extract.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "CurrentsBot/1.0 (+https://currents-e6bf.apps.grok.bot)" },
});

const robotsCache = new Map();
let catalog = [];
let lastIngestAt = 0;
let ingesting = null;

export function getCatalog() {
  return catalog;
}

async function loadFeeds() {
  const raw = await readFile(path.join(__dirname, "..", "data", "feeds.json"), "utf8");
  return JSON.parse(raw);
}

async function robotsAllows(pageUrl) {
  try {
    const url = new URL(pageUrl);
    const robotsUrl = `${url.origin}/robots.txt`;
    if (!robotsCache.has(robotsUrl)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      let text = "";
      try {
        const res = await fetch(robotsUrl, {
          signal: controller.signal,
          headers: { "User-Agent": "CurrentsBot/1.0" },
          redirect: "follow",
        });
        text = res.ok ? await res.text() : "";
      } finally {
        clearTimeout(timer);
      }
      robotsCache.set(robotsUrl, text);
    }
    const robots = robotsCache.get(robotsUrl) || "";
    const lines = robots.split(/\r?\n/);
    let active = false;
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^user-agent:\s*\*/i.test(trimmed) || /^user-agent:\s*currentsbot/i.test(trimmed)) {
        active = true;
        continue;
      }
      if (/^user-agent:/i.test(trimmed)) active = false;
      if (active && /^disallow:\s*\/\s*$/i.test(trimmed)) return false;
    }
    return true;
  } catch {
    return true;
  }
}

function rssImage(item) {
  const media = item.enclosure?.url || item["media:content"]?.url || item["media:thumbnail"]?.url;
  if (media && isSafeHttpUrl(media)) return media;
  const html = String(item.content || item["content:encoded"] || "");
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && isSafeHttpUrl(match[1])) return match[1];
  return "";
}

async function fetchOgImage(pageUrl) {
  if (!(await robotsAllows(pageUrl))) return "";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "CurrentsBot/1.0" },
      redirect: "follow",
    });
    if (!res.ok) return "";
    const html = (await res.text()).slice(0, 120_000);
    const og =
      html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    const image = og?.[1] || "";
    return isSafeHttpUrl(image) ? image : "";
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

function leadFrom(item) {
  const text = decodeEntities(item.contentSnippet || item.summary || item.content || item["content:encoded"] || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 280);
}

function leadForReader(item, fallback) {
  const text = decodeEntities(item.contentSnippet || item.summary || item.content || item["content:encoded"] || fallback || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 700) return text;
  const clipped = text.slice(0, 700);
  const stop = Math.max(clipped.lastIndexOf(". "), clipped.lastIndexOf("。"), clipped.lastIndexOf("! "), clipped.lastIndexOf("? "));
  return (stop > 200 ? clipped.slice(0, stop + 1) : clipped).trim();
}

function rssParagraphs(item) {
  const html = String(item["content:encoded"] || item.content || "");
  return paragraphsFromHtml(html);
}

async function mapItem(feed, item) {
  const url = canonicalUrl(item.link || item.guid || "");
  if (!url) return null;
  const title = cleanHeadline(item.title || "");
  if (!title) return null;
  const lead = leadFrom(item);
  const sample = `${title} ${lead}`;
  const guessed = franc(sample, { minLength: 20 });
  if (!matchesExpectedLanguage(sample, feed.lang, guessed)) return null;
  const categories = (item.categories || []).map((c) => String(c));
  const topics = classifyTopics(title, lead, categories, feed.defaultTopic);
  let imageUrl = rssImage(item);
  if (!imageUrl && process.env.CURRENTS_SNAPSHOT !== "1") imageUrl = await fetchOgImage(url);
  const keywords = extractKeywordsFallback(title, lead);
  const embedding = null;
  const publishedAt = item.isoDate || item.pubDate || new Date().toISOString();
  return {
    id: `rss-${createHash("sha1").update(url).digest("hex").slice(0, 16)}`,
    type: "news",
    title,
    description: "",
    language: feed.language,
    topic: topics[0],
    topics,
    keywords,
    imageUrl:
      imageUrl ||
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=640&h=360&fit=crop",
    source: feed.publisher,
    author: String(item.creator || item.author || "").replace(/^https?:\/\/\S+$/, "").slice(0, 80),
    publishedAt: new Date(publishedAt).toISOString(),
    url,
    paragraphs: rssParagraphs(item),
    lead: leadForReader(item, lead),
    embedding,
    clusterId: null,
    hidden: false,
  };
}

function cluster(items) {
  const threshold = 0.92;
  const kept = [];
  for (const item of items) {
    const published = new Date(item.publishedAt).getTime();
    let merged = false;
    for (const existing of kept) {
      if (existing.language !== item.language) continue;
      if (Math.abs(new Date(existing.publishedAt).getTime() - published) > 48 * 3600 * 1000) {
        continue;
      }
      if (!existing.embedding || !item.embedding) continue;
      if (cosine(existing.embedding, item.embedding) >= threshold) {
        item.hidden = true;
        item.clusterId = existing.id;
        merged = true;
        break;
      }
    }
    if (!merged) kept.push(item);
  }
  return items;
}

export async function ingestAll() {
  // Deduplicate while a crawl is in flight. Callers must not bypass this by
  // re-entering when the previous crawl left an empty catalog (see ensureCatalog).
  if (ingesting) return ingesting;
  ingesting = (async () => {
    const feeds = await loadFeeds();
    const collected = [];
    const seen = new Set();
    for (const feed of feeds) {
      try {
        const parsed = await parser.parseURL(feed.url);
        const entries = (parsed.items || []).slice(0, 30);
        for (const entry of entries) {
          const mapped = await mapItem(feed, entry);
          if (!mapped || seen.has(mapped.url)) continue;
          seen.add(mapped.url);
          collected.push(mapped);
        }
      } catch (error) {
        console.error(`ingest ${feed.id}:`, error instanceof Error ? error.message : error);
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    // Stamp lastIngestAt even when zero articles so empty crawls cool down.
    catalog = collected;
    lastIngestAt = Date.now();
    console.log(`ingest: ${catalog.length} articles`);
    if (catalog.length > 0) void refineCatalog();
    return catalog;
  })().finally(() => {
    ingesting = null;
  });
  return ingesting;
}

export async function ingestAndRefine() {
  await ingestAll();
  await refineCatalog();
  return catalog;
}

async function refineCatalog() {
  const snapshot = catalog;
  for (const item of snapshot) {
    try {
      item.keywords = await extractKeywords(item.title, item.title);
      item.embedding = await embedItem(item.title, item.title);
    } catch {
      // Keep fallback keywords if the embedding model is unavailable.
    }
  }
  catalog = cluster(snapshot).filter((item) => !item.hidden);
  console.log(`refine: ${catalog.length} visible articles`);
}

export function ingestAgeMs() {
  return lastIngestAt ? Date.now() - lastIngestAt : Number.POSITIVE_INFINITY;
}
