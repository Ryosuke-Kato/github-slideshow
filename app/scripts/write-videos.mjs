import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { franc } from "franc-min";
import {
  classifyTopics,
  decodeEntities,
  extractKeywordsFallback,
  isSafeHttpUrl,
  languageNameFromCode,
  resolveLanguageCode,
} from "../server/text.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONCURRENCY = 6;
/** Atom feeds only expose ~15 Shorts; Innertube Shorts tab fills toward the KPI. */
const INNERTUBE_PAGES = 3;
const PER_CHANNEL_CAP = 48;
const YT_CLIENT = {
  clientName: "WEB",
  clientVersion: "2.20241201.00.00",
  hl: "en",
  gl: "US",
};

const LANGUAGE_TO_CODE = {
  English: "en",
  Français: "fr",
  简体中文: "zh-cn",
  繁體中文: "zh-tw",
  "Simplified Chinese": "zh-cn",
  "Traditional Chinese": "zh-tw",
  中文: "zh-cn",
  Español: "es",
  日本語: "ja",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
  Türkçe: "tr",
  Turkish: "tr",
  "Tiếng Việt": "vi",
  Vietnamese: "vi",
  Русский: "ru",
  Russian: "ru",
  한국어: "ko",
  Korean: "ko",
};

function shortsPlaylistId(channelId) {
  return `UUSH${String(channelId).slice(2)}`;
}

function tag(xml, name) {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return match?.[1] ? decodeEntities(match[1]).trim() : "";
}

async function fetchXml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CurrentsBot/1.0)" },
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function detectItemLanguage(title, description, channel) {
  const sample = `${title} ${description}`.trim();
  const preferred =
    channel.lang || LANGUAGE_TO_CODE[channel.language] || String(channel.language || "").toLowerCase();
  const guessed = franc(sample, { minLength: 12 });
  const code = resolveLanguageCode(sample, guessed, preferred);
  const detected = languageNameFromCode(code);

  // Curated channel language wins when the script is compatible.
  if (channel.language === "简体中文" || channel.language === "繁體中文") {
    if (/[\u4e00-\u9fff]/.test(sample) && !/[\u3040-\u30ff]/.test(sample)) return channel.language;
    return ""; // drop English-only uploads from Chinese channels
  }
  if (channel.language === "日本語") {
    if (/[\u3040-\u30ff]/.test(sample) || /[\u4e00-\u9fff]/.test(sample)) return "日本語";
    return "";
  }
  if (channel.language === "한국어") {
    if (/[\uAC00-\uD7AF]/.test(sample)) return "한국어";
    return "";
  }
  if (channel.language === "Русский") {
    if (/[\u0400-\u04FF]/.test(sample)) return "Русский";
    return "";
  }
  if (channel.language === "Türkçe" || channel.language === "Tiếng Việt") {
    // Latin-script languages: trust the channel when text is mostly Latin.
    const letters = sample.replace(/[^\p{L}]/gu, "");
    if (letters.length >= 6) {
      const latin = (letters.match(/\p{Script=Latin}/gu) || []).length;
      if (latin / letters.length >= 0.7) return channel.language;
    }
    return detected === channel.language ? channel.language : detected || channel.language;
  }
  if (
    channel.language &&
    ["English", "Français", "Español", "Deutsch", "Italiano", "Português"].includes(channel.language)
  ) {
    if (detected && detected !== channel.language) {
      // Keep clear cross-language Shorts under their detected label.
      return detected;
    }
    return channel.language;
  }
  return detected;
}

function looksLikeShort(entry, title, description, fromShortsPlaylist) {
  if (fromShortsPlaylist) return true;
  const link = entry.match(/<link[^>]+href="([^"]+)"/i)?.[1] || "";
  if (/\/shorts\//i.test(link)) return true;
  const hay = `${title} ${description}`.toLowerCase();
  return /#shorts\b|\/shorts\/|youtube shorts/i.test(hay);
}

function parseEntries(xml, channel, fromShortsPlaylist) {
  const entries = xml.split(/<entry>/i).slice(1);
  const items = [];
  let skippedLang = 0;
  let skippedNotShort = 0;
  for (const entry of entries) {
    const videoId = tag(entry, "yt:videoId");
    const title = tag(entry, "title");
    if (!videoId || !title) continue;
    const description = tag(entry, "media:description")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 500);
    if (!looksLikeShort(entry, title, description, fromShortsPlaylist)) {
      skippedNotShort += 1;
      continue;
    }
    const language = detectItemLanguage(title, description, channel);
    if (!language) {
      skippedLang += 1;
      continue;
    }
    const topics = classifyTopics(title, description, [], channel.defaultTopic);
    const published = tag(entry, "published") || new Date().toISOString();
    const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/i);
    const thumb = thumbMatch?.[1] || "";
    const imageUrl =
      thumb && isSafeHttpUrl(thumb) && /i\.ytimg\.com|ggpht\.com|googleusercontent\.com/i.test(thumb)
        ? thumb
        : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    items.push({
      id: `yt-${createHash("sha1").update(videoId).digest("hex").slice(0, 16)}`,
      type: "video",
      title,
      description,
      language,
      topic: topics[0],
      topics,
      keywords: extractKeywordsFallback(title, description),
      imageUrl,
      source: channel.publisher,
      author: channel.publisher,
      accountIcon: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
      publishedAt: new Date(published).toISOString(),
      url: `https://www.youtube.com/shorts/${videoId}`,
      videoId,
      platform: "youtube",
    });
  }
  return { items, skippedLang, skippedNotShort };
}

function walkRenderers(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (node.reelItemRenderer || node.shortsLockupViewModel) {
    out.push(node.reelItemRenderer || node.shortsLockupViewModel);
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach((child) => walkRenderers(child, out));
    else if (value && typeof value === "object") walkRenderers(value, out);
  }
  return out;
}

function extractInnertubeShorts(data) {
  const items = [];
  for (const renderer of walkRenderers(data)) {
    const videoId =
      renderer.videoId ||
      renderer.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
      String(renderer.entityId || "").replace(/^shorts-shelf-item-/, "");
    const title =
      renderer.headline?.simpleText ||
      renderer.overlayMetadata?.primaryText?.content ||
      renderer.title?.simpleText ||
      "";
    if (videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)) items.push({ videoId, title });
  }
  if (items.length === 0) {
    const text = JSON.stringify(data);
    for (const match of text.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)) {
      items.push({ videoId: match[1], title: "" });
    }
  }
  const byId = new Map();
  for (const item of items) {
    if (!byId.has(item.videoId)) byId.set(item.videoId, item);
  }
  return [...byId.values()];
}

function continuationToken(data) {
  const text = JSON.stringify(data);
  const match =
    text.match(/"continuationCommand":\{"token":"([^"]+)"/) ||
    text.match(/"token":"([A-Za-z0-9%_-]{80,})"/);
  return match?.[1] || "";
}

async function fetchInnertube(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; CurrentsBot/1.0)",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`innertube HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function ingestInnertubeShorts(channel) {
  const context = { client: YT_CLIENT };
  const collected = [];
  try {
    let data = await fetchInnertube({
      context,
      browseId: channel.channelId,
      params: "EgZzaG9ydHPyBgUKA5oBAA%3D%3D",
    });
    collected.push(...extractInnertubeShorts(data));
    let token = continuationToken(data);
    for (let page = 1; page < INNERTUBE_PAGES && token; page += 1) {
      data = await fetchInnertube({ context, continuation: token });
      collected.push(...extractInnertubeShorts(data));
      token = continuationToken(data);
    }
  } catch (error) {
    console.warn(`videos ${channel.id} innertube: ${error instanceof Error ? error.message : error}`);
  }
  const byId = new Map();
  for (const row of collected) {
    if (!byId.has(row.videoId)) byId.set(row.videoId, row);
  }
  return [...byId.values()];
}

function toFeedItem(channel, videoId, title, description, publishedAt) {
  const sample = `${title} ${description}`.trim();
  // Innertube rows sometimes omit titles; trust the curated channel language then.
  const language = sample
    ? detectItemLanguage(title, description, channel)
    : channel.language || "";
  if (!language) return null;
  const topics = classifyTopics(title || channel.defaultTopic, description, [], channel.defaultTopic);
  return {
    id: `yt-${createHash("sha1").update(videoId).digest("hex").slice(0, 16)}`,
    type: "video",
    title: title || `${channel.publisher} Short`,
    description: description || "",
    language,
    topic: topics[0],
    topics,
    keywords: extractKeywordsFallback(title, description),
    imageUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    source: channel.publisher,
    author: channel.publisher,
    accountIcon: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
    publishedAt: publishedAt || new Date(0).toISOString(),
    url: `https://www.youtube.com/shorts/${videoId}`,
    videoId,
    platform: "youtube",
  };
}

async function ingestChannel(channel) {
  const urls = [
    {
      url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${shortsPlaylistId(channel.channelId)}`,
      shorts: true,
    },
    {
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.channelId}`,
      shorts: false,
    },
  ];
  const collected = [];
  let skippedLang = 0;
  let skippedNotShort = 0;
  for (const source of urls) {
    try {
      const xml = await fetchXml(source.url);
      const parsed = parseEntries(xml, channel, source.shorts);
      collected.push(...parsed.items);
      skippedLang += parsed.skippedLang;
      skippedNotShort += parsed.skippedNotShort;
    } catch (error) {
      if (source.shorts) {
        console.warn(`videos ${channel.id}: ${error instanceof Error ? error.message : error}`);
      }
    }
  }

  const byVideoId = new Map(collected.map((item) => [item.videoId, item]));
  const innertube = await ingestInnertubeShorts(channel);
  let innertubeAdded = 0;
  for (const row of innertube) {
    if (byVideoId.has(row.videoId)) continue;
    const item = toFeedItem(channel, row.videoId, row.title, "", "");
    if (!item) {
      skippedLang += 1;
      continue;
    }
    byVideoId.set(row.videoId, item);
    innertubeAdded += 1;
  }

  const items = [...byVideoId.values()]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, PER_CHANNEL_CAP);
  console.log(
    `videos ${channel.id}: ${items.length} kept (+${innertubeAdded} innertube), ${skippedLang} language-skipped, ${skippedNotShort} non-shorts`,
  );
  return items;
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

const channels = JSON.parse(await readFile(path.join(root, "data", "videoChannels.json"), "utf8"));
const batches = await mapPool(channels, CONCURRENCY, (channel) => ingestChannel(channel));
const all = batches.flat();
const byId = new Map();
for (const item of all) {
  if (!byId.has(item.id)) byId.set(item.id, item);
}
const items = [...byId.values()].sort(
  (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
);
const payload = JSON.stringify({ generatedAt: new Date().toISOString(), items });
await mkdir(path.join(root, "public"), { recursive: true });
await writeFile(path.join(root, "public", "videos.json"), payload);
await writeFile(path.join(root, "src", "data", "videoSnapshot.json"), payload);
const byLang = items.reduce((acc, item) => {
  acc[item.language] = (acc[item.language] || 0) + 1;
  return acc;
}, {});
console.log(`wrote ${items.length} short videos`, byLang);
process.exit(0);
