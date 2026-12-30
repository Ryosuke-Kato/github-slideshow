import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import Parser from "rss-parser";
import { franc } from "franc-min";
import {
  canonicalUrl,
  classifyTopics,
  cleanHeadline,
  decodeEntities,
  extractKeywordsFallback,
  isReadableBody,
  matchesExpectedLanguage,
  detectLanguage,
  cosine,
} from "./text.mjs";
import { embedItem, extractKeywords } from "./keywords.mjs";
import {
  SAMPLE_IMAGE,
  fetchArticleDetails,
  paragraphsFromHtml,
  paragraphsFromText,
  displayImageUrl,
  resolveImageUrl,
} from "./extract.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "CurrentsBot/1.0 (+https://currents-e6bf.apps.grok.bot)" },
  customFields: {
    item: ["media:content", "media:thumbnail", "media:group", "content:encoded", "itunes:image"],
  },
});

const CHARSET_ALIASES = {
  "windows-1251": "windows-1251",
  cp1251: "windows-1251",
  "windows-1252": "windows-1252",
  latin1: "windows-1252",
  "iso-8859-1": "windows-1252",
  gb2312: "gbk",
  gbk: "gbk",
  gb18030: "gb18030",
  big5: "big5",
  "shift-jis": "shift-jis",
  sjis: "shift-jis",
  "euc-kr": "euc-kr",
};

function charsetFrom(contentType, xmlHead) {
  const header = String(contentType || "").match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1];
  const declared = String(xmlHead || "").match(/encoding\s*=\s*["']([^"']+)["']/i)?.[1];
  const raw = String(header || declared || "utf-8").trim().toLowerCase();
  return CHARSET_ALIASES[raw] || raw;
}

function maybeGunzip(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    return gunzipSync(bytes);
  }
  return bytes;
}

function decodeFeedXml(buffer, contentType) {
  const bytes = maybeGunzip(buffer);
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 240));
  const charset = charsetFrom(contentType, head);
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

function sanitizeFeedXml(xml) {
  return String(xml || "")
    .replace(/^\uFEFF/, "")
    .replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;")
    .replace(/(\s[\w:.-]+)=([^\s"'=<>`]+)/g, '$1="$2"')
    .replace(/"([A-Za-z_:][\w:.-]*=)/g, '" $1')
    .replace(/<project>/gi, "<channel>")
    .replace(/<\/project>/gi, "</channel>");
}

async function fetchFeedResponse(url, userAgent) {
  return fetch(url, {
    headers: {
      "User-Agent": userAgent,
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(25000),
  });
}

async function parseFeed(url) {
  const chromeUa =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
  let response;
  try {
    response = await fetchFeedResponse(url, "CurrentsBot/1.0 (+https://currents-e6bf.apps.grok.bot)");
  } catch {
    // Timeouts and transient network errors often succeed on a second try.
    response = await fetchFeedResponse(url, chromeUa);
  }
  // Some publishers reject the bot UA on otherwise public RSS endpoints.
  if (response.status === 403 || response.status === 404 || response.status === 406) {
    response = await fetchFeedResponse(url, chromeUa);
  }
  // Rate limits and brief origin errors often clear after a short pause.
  if (response.status === 403 || response.status === 429 || response.status === 502 || response.status === 503) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    response = await fetchFeedResponse(url, chromeUa);
  }
  if (!response.ok) throw new Error(`Status code ${response.status}`);
  const xml = sanitizeFeedXml(decodeFeedXml(await response.arrayBuffer(), response.headers.get("content-type")));
  return parser.parseString(xml);
}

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

function mediaUrl(value) {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    for (const entry of value) {
      const url = mediaUrl(entry);
      if (url) return url;
    }
    return "";
  }
  return String(value.url || value.href || value.$?.url || value.$?.href || "").trim();
}

function upgradeThumb(url) {
  return String(url || "").replace(/\/ace\/(?:standard|branded_news)\/\d+\//, "/ace/standard/976/");
}

function rssImage(item, pageUrl) {
  const enclosureType = String(item.enclosure?.type || "");
  const enclosureUrl =
    !enclosureType || enclosureType.startsWith("image/") ? mediaUrl(item.enclosure) : "";
  const candidates = [
    enclosureUrl,
    mediaUrl(item["media:content"]),
    mediaUrl(item["media:thumbnail"]),
    mediaUrl(item["media:group"]?.["media:content"]),
    mediaUrl(item["media:group"]?.["media:thumbnail"]),
    mediaUrl(item["itunes:image"]),
    mediaUrl(item.itunes?.image),
  ];
  const html = String(item["content:encoded"] || item.content || item.summary || "");
  const fromHtml =
    html.match(/<img[^>]+(?:src|data-src)=["']([^"']+)["']/i)?.[1] ||
    html.match(/https?:\/\/(?:cdn-images|miro\.medium|imgu\.web\.nhk)[^"'\\\s>]+\.(?:jpg|jpeg|png|webp)/i)?.[0] ||
    "";
  candidates.push(fromHtml);
  for (const candidate of candidates) {
    const resolved = resolveImageUrl(upgradeThumb(candidate), pageUrl);
    if (resolved) return resolved;
  }
  return "";
}

function isSampleImage(url) {
  return !url || url === SAMPLE_IMAGE || /unsplash\.com\/photo-1504711434969/i.test(url);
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
  const fromHtml = paragraphsFromHtml(html).filter((paragraph) => isReadableBody(paragraph));
  if (fromHtml.length > 0) return fromHtml;
  return paragraphsFromText(item.contentSnippet || item.summary || item.content || html);
}

function rssText(value) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    if (typeof value._ === "string") return value._;
    if (typeof value.href === "string") return value.href;
    if (value.$ && typeof value.$.href === "string") return value.$.href;
  }
  return "";
}

function alignBbcChineseUrl(url, language) {
  if (!/bbc\.com\/zhongwen\/articles\//i.test(url)) return url;
  const target = language === "繁體中文" ? "trad" : "simp";
  if (/\/(trad|simp)(?=\/|$|\?)/i.test(url)) {
    return url.replace(/\/(trad|simp)(?=\/|$|\?)/i, `/${target}`);
  }
  return url.replace(/\/articles\/([^/?#]+)/i, `/articles/$1/${target}`);
}

function chineseLanguageFor(feed, sample) {
  if (feed.language !== "简体中文" && feed.language !== "繁體中文") return feed.language;
  // Trust the feed label. BBC Simplified and Traditional feeds can share a /trad URL.
  const detected = detectLanguage(sample, "");
  if (feed.language === "繁體中文" && detected === "zh-cn") return "繁體中文";
  if (feed.language === "简体中文" && detected === "zh-tw") return "简体中文";
  return feed.language;
}

async function mapItem(feed, item) {
  const rawUrl = canonicalUrl(rssText(item.link) || rssText(item.guid) || "");
  if (!rawUrl) return null;
  const title = cleanHeadline(rssText(item.title) || "");
  if (!title) return null;
  const lead = leadFrom(item);
  const sample = `${title} ${lead}`;
  const guessed = franc(sample, { minLength: 20 });
  if (!matchesExpectedLanguage(sample, feed.lang, guessed)) return null;
  const language = chineseLanguageFor(feed, sample);
  const url = canonicalUrl(alignBbcChineseUrl(rawUrl, language)) || rawUrl;
  const categories = (item.categories || []).map((c) => rssText(c) || String(c));
  const topics = classifyTopics(title, lead, categories, feed.defaultTopic);
  // Keep the crawl fast: RSS media first, article-page images during enrich.
  const imageUrl = rssImage(item, url);
  const keywords = extractKeywordsFallback(title, lead);
  const embedding = null;
  const publishedAt = item.isoDate || item.pubDate || new Date().toISOString();
  return {
    id: `rss-${createHash("sha1").update(url).digest("hex").slice(0, 16)}`,
    type: "news",
    title,
    description: "",
    language,
    topic: topics[0],
    topics,
    keywords,
    imageUrl: displayImageUrl(imageUrl) || SAMPLE_IMAGE,
    source: feed.publisher,
    author: rssText(item.creator || item.author || "").replace(/^https?:\/\/\S+$/, "").slice(0, 80),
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
    const failed = [];
    const ingestFeed = async (feed) => {
      const parsed = await parseFeed(feed.url);
      const entries = (parsed.items || []).slice(0, 30);
      for (const entry of entries) {
        const mapped = await mapItem(feed, entry);
        const seenKey = `${mapped?.language || ""}::${mapped?.url || ""}`;
        if (!mapped || seen.has(seenKey)) continue;
        seen.add(seenKey);
        collected.push(mapped);
      }
    };
    for (const feed of feeds) {
      try {
        await ingestFeed(feed);
      } catch (error) {
        failed.push(feed);
        console.error(`ingest ${feed.id}:`, error instanceof Error ? error.message : error);
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    // A publisher that rate-limited mid-crawl often answers after the rest of the pool.
    if (failed.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      for (const feed of failed) {
        try {
          await ingestFeed(feed);
        } catch (error) {
          console.error(`ingest retry ${feed.id}:`, error instanceof Error ? error.message : error);
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
    // Stamp lastIngestAt even when zero articles so empty crawls cool down.
    catalog = collected;
    lastIngestAt = Date.now();
    console.log(`ingest: ${catalog.length} articles`);
    if (catalog.length > 0) {
      void (async () => {
        await refineCatalog();
        if (process.env.CURRENTS_SNAPSHOT !== "1") await enrichCatalog();
      })();
    }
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

async function enrichCatalog() {
  const snapshot = catalog;
  const pending = snapshot
    .filter((item) => isSampleImage(item.imageUrl) || !(item.paragraphs || []).length)
    .concat(snapshot.filter((item) => !isSampleImage(item.imageUrl) && (item.paragraphs || []).length));
  const concurrency = 6;
  let filledImages = 0;
  let filledText = 0;
  for (let i = 0; i < pending.length; i += concurrency) {
    if (catalog !== snapshot) return;
    const batch = pending.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (item) => {
        try {
          const details = await fetchArticleDetails(item.url);
          if (!details) return;
          if (details.imageUrl && isSampleImage(item.imageUrl)) {
            item.imageUrl = displayImageUrl(details.imageUrl);
            filledImages += 1;
          } else if (details.imageUrl && /\/ace\/(?:standard|ws)\/240\//.test(item.imageUrl || "")) {
            item.imageUrl = displayImageUrl(details.imageUrl);
          }
          const paragraphs = (details.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
          const existing = (item.paragraphs || []).filter((paragraph) => isReadableBody(paragraph));
          if (paragraphs.length > existing.length) {
            item.paragraphs = paragraphs;
            filledText += 1;
          } else if (existing.length !== (item.paragraphs || []).length) {
            item.paragraphs = existing;
          }
          if (details.author && !item.author) item.author = details.author;
        } catch {
          // Keep the RSS fields when the article page cannot be read.
        }
      }),
    );
    if (i === 0 || (i / concurrency) % 20 === 0) {
      console.log(`enrich: ${Math.min(i + concurrency, pending.length)}/${pending.length}`);
    }
  }
  if (catalog === snapshot) {
    console.log(`enrich: images+${filledImages} text+${filledText} of ${snapshot.length}`);
  }
}

export function ingestAgeMs() {
  return lastIngestAt ? Date.now() - lastIngestAt : Number.POSITIVE_INFINITY;
}
