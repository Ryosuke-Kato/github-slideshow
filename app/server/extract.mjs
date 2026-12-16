import { decodeEntities, isSafeHttpUrl } from "./text.mjs";

function meta(html, names) {
  for (const name of names) {
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, "i"),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return decodeEntities(match[1]).trim();
    }
  }
  return "";
}

function textOf(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function extractArticle(html, pageUrl) {
  const image = meta(html, ["og:image", "twitter:image"]);
  let author = meta(html, ["author", "article:author", "byl"]);
  if (/^https?:\/\//i.test(author) || author.length > 80) author = "";
  if (!author) {
    const named = html.match(/"author"\s*:\s*\[\s*\{[^}]*"name"\s*:\s*"([^"]+)"/) ||
      html.match(/class="[^"]*author__name__title[^"]*"[^>]*>\s*([^<]{2,80})/i);
    author = named?.[1] ? decodeEntities(named[1]).trim() : "";
  }
  if (/^https?:\/\//i.test(author) || author.length > 80) author = "";
  const publisher = meta(html, ["og:site_name", "application-name"]);
  const publishedAt =
    meta(html, ["article:published_time", "og:updated_time", "publish-date", "date"]) || "";

  const paragraphs = paragraphsFromHtml(html);

  return {
    imageUrl: isSafeHttpUrl(image) ? image : "",
    author,
    publisher,
    publishedAt,
    paragraphs,
    pageUrl,
  };
}

export function paragraphsFromHtml(html) {
  const source = String(html || "");
  const body = source.match(/class="[^"]*(?:t-content__body|article-body|story-body)[^"]*"[\s\S]{0,80000}/i)?.[0] || "";
  const paragraphs = [];
  const seen = new Set();
  for (const region of [body, source]) {
    const blocks = region.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
    for (const block of blocks) {
      const text = textOf(block);
      if (text.length < 60 || seen.has(text)) continue;
      if (/cookie|subscribe|sign up|newsletter|continue reading|autoriser les cookies|copyright|lecteur vidéo|n['’]existe pas|à lire aussi|a lire aussi|suivez toute|téléchargeant l.application|also read|read more|^up next\b|\bvideo,\s*\d{2}:\d{2}/i.test(text)) continue;
      if (/^publi[ée] le\b/i.test(text) && text.length < 90) continue;
      seen.add(text);
      paragraphs.push(text.slice(0, 700));
      if (paragraphs.length === 3) return paragraphs;
    }
  }
  return paragraphs;
}

const mediumFeeds = new Map();

async function mediumParagraphs(pageUrl) {
  let author = "";
  try {
    const pathName = new URL(pageUrl).pathname;
    const match = pathName.match(/^\/@([^/]+)\//);
    author = match?.[1] || "";
  } catch {
    return [];
  }
  if (!author) return [];
  if (!mediumFeeds.has(author)) {
    mediumFeeds.set(
      author,
      fetch(`https://medium.com/feed/@${encodeURIComponent(author)}`, {
        headers: { "User-Agent": "CurrentsBot/1.0" },
        redirect: "follow",
      })
        .then((res) => (res.ok ? res.text() : ""))
        .catch(() => ""),
    );
  }
  const xml = await mediumFeeds.get(author);
  if (!xml) return [];
  const slug = pageUrl.split("?")[0].split("/").filter(Boolean).pop() || "";
  const items = xml.split(/<item>/i).slice(1);
  const hit = items.find((item) => slug && item.includes(slug)) || "";
  const encoded = hit.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/i)?.[1] || "";
  const html = encoded.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return paragraphsFromHtml(html);
}

export async function fetchArticleDetails(pageUrl) {
  if (!isSafeHttpUrl(pageUrl)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "CurrentsBot/1.0" },
      redirect: "follow",
    });
    if (res.ok) {
      const html = (await res.text()).slice(0, 700_000);
      const details = extractArticle(html, pageUrl);
      if (details.paragraphs.length > 0) return details;
      if (/medium\.com/i.test(pageUrl)) {
        const paragraphs = await mediumParagraphs(pageUrl);
        if (paragraphs.length) return { ...details, paragraphs };
      }
      return details;
    }
    if (/medium\.com/i.test(pageUrl)) {
      const paragraphs = await mediumParagraphs(pageUrl);
      if (paragraphs.length) {
        return { imageUrl: "", author: "", publisher: "Medium", publishedAt: "", paragraphs, pageUrl };
      }
    }
    return null;
  } catch {
    if (/medium\.com/i.test(pageUrl)) {
      const paragraphs = await mediumParagraphs(pageUrl).catch(() => []);
      if (paragraphs.length) {
        return { imageUrl: "", author: "", publisher: "Medium", publishedAt: "", paragraphs, pageUrl };
      }
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}
