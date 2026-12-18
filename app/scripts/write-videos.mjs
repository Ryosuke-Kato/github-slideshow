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

const LANGUAGE_TO_CODE = {
  English: "en",
  Français: "fr",
  中文: "zh",
  Español: "es",
  日本語: "ja",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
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
  const timer = setTimeout(() => controller.abort(), 12000);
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
  // Prefer content detection so multilingual Shorts playlists are labeled correctly.
  // Fall back to the channel language only when franc is unsure and the script fits.
  const code = resolveLanguageCode(sample, guessed, preferred);
  return languageNameFromCode(code);
}

async function ingestChannel(channel) {
  const playlistId = shortsPlaylistId(channel.channelId);
  const url = `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`;
  try {
    const xml = await fetchXml(url);
    const entries = xml.split(/<entry>/i).slice(1);
    const items = [];
    let skippedLang = 0;
    for (const entry of entries) {
      const videoId = tag(entry, "yt:videoId");
      const title = tag(entry, "title");
      if (!videoId || !title) continue;
      const description = tag(entry, "media:description")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 500);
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
    console.log(`videos ${channel.id}: ${items.length} kept, ${skippedLang} language-skipped`);
    return items;
  } catch (error) {
    console.warn(`videos ${channel.id}: ${error instanceof Error ? error.message : error}`);
    return [];
  }
}

const channels = JSON.parse(await readFile(path.join(root, "data", "videoChannels.json"), "utf8"));
const all = [];
for (const channel of channels) {
  all.push(...(await ingestChannel(channel)));
}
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
