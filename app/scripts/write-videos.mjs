import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeEntities, isSafeHttpUrl } from "../server/text.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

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

async function ingestChannel(channel) {
  const playlistId = shortsPlaylistId(channel.channelId);
  const url = `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`;
  try {
    const xml = await fetchXml(url);
    const entries = xml.split(/<entry>/i).slice(1);
    const items = [];
    for (const entry of entries) {
      const videoId = tag(entry, "yt:videoId");
      const title = tag(entry, "title");
      if (!videoId || !title) continue;
      const description = tag(entry, "media:description")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 500);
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
        language: channel.language,
        topic: channel.defaultTopic,
        topics: [channel.defaultTopic],
        keywords: [],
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
    console.log(`videos ${channel.id}: ${items.length}`);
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
console.log(`wrote ${items.length} short videos`);
process.exit(0);
