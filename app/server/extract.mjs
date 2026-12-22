import { decodeEntities, isReadableBody, isSafeHttpUrl } from "./text.mjs";

export const SAMPLE_IMAGE = "/sample-article.svg";
const PAGE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
};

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

function absolutize(raw, pageUrl) {
  const value = decodeEntities(String(raw || "")).trim();
  if (!value) return "";
  try {
    const url = pageUrl ? new URL(value, pageUrl) : new URL(value);
    return isSafeHttpUrl(url.toString()) ? url.toString() : "";
  } catch {
    return "";
  }
}

function looksLikeImageUrl(url) {
  if (!url) return false;
  if (/\.(?:svg)(?:$|\?)/i.test(url) && /logo|icon|sprite|avatar/i.test(url)) return false;
  if (/(?:pixel|spacer|tracking|1x1|blank)\.(?:gif|png)/i.test(url)) return false;
  return true;
}

export function resolveImageUrl(raw, pageUrl = "") {
  const url = absolutize(raw, pageUrl);
  return looksLikeImageUrl(url) ? url : "";
}

function jsonLdImages(html, pageUrl) {
  const blocks = String(html || "").match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  const found = [];
  for (const block of blocks) {
    const json = block.replace(/^[\s\S]*?>/, "").replace(/<\/script>$/i, "");
    try {
      const data = JSON.parse(json);
      const nodes = Array.isArray(data) ? data : data?.["@graph"] ? data["@graph"] : [data];
      for (const node of nodes) {
        const image = node?.image || node?.thumbnailUrl;
        const values = Array.isArray(image) ? image : [image];
        for (const value of values) {
          const raw = typeof value === "string" ? value : value?.url || value?.contentUrl || "";
          const resolved = resolveImageUrl(raw, pageUrl);
          if (resolved) found.push(resolved);
        }
      }
    } catch {
      // Ignore invalid publisher JSON-LD.
    }
  }
  return found;
}

export function extractImage(html, pageUrl = "") {
  const candidates = [
    meta(html, ["og:image:secure_url", "og:image:url", "og:image", "twitter:image", "twitter:image:src"]),
    html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i)?.[1] || "",
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']image_src["']/i)?.[1] || "",
    ...jsonLdImages(html, pageUrl),
  ];
  for (const candidate of candidates) {
    const resolved = resolveImageUrl(candidate, pageUrl);
    if (resolved) return resolved;
  }
  const img = html.match(/<img[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/i)?.[1] || "";
  return resolveImageUrl(img, pageUrl);
}

export function extractArticle(html, pageUrl) {
  const image = extractImage(html, pageUrl);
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
    imageUrl: image,
    author,
    publisher,
    publishedAt,
    paragraphs,
    pageUrl,
  };
}

function minParagraphLength(text) {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(text) ? 16 : 40;
}

function keepParagraph(text, seen) {
  if (!text || seen.has(text) || !isReadableBody(text)) return false;
  if (text.length < minParagraphLength(text)) return false;
  if (/cookie|subscribe|sign up|newsletter|continue reading|autoriser les cookies|copyright|lecteur vidéo|n['’]existe pas|à lire aussi|a lire aussi|suivez toute|téléchargeant l.application|also read|read more|^up next\b|\bvideo,\s*\d{2}:\d{2}/i.test(text)) {
    return false;
  }
  if (/^publi[ée] le\b/i.test(text) && text.length < 90) return false;
  return true;
}

export function paragraphsFromText(raw) {
  const text = decodeEntities(String(raw || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (!isReadableBody(text)) return [];
  const parts = text
    .split(/(?<=[.!?。！？])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const paragraphs = [];
  let current = "";
  for (const part of parts.length ? parts : [text]) {
    const next = current ? `${current} ${part}` : part;
    if (next.length < 180) {
      current = next;
      continue;
    }
    if (keepParagraph(current || next, new Set(paragraphs))) paragraphs.push((current || next).slice(0, 700));
    current = current ? part : "";
    if (paragraphs.length === 3) return paragraphs;
  }
  if (current && keepParagraph(current, new Set(paragraphs))) paragraphs.push(current.slice(0, 700));
  return paragraphs.slice(0, 3);
}

export function paragraphsFromHtml(html) {
  const source = String(html || "");
  const body =
    source.match(
      /<(?:article|div|section)[^>]*(?:article-body|article__body|story-body|story__body|t-content__body|post-content|entry-content|article-content)[^>]*>[\s\S]{0,80000}/i,
    )?.[0] || "";
  const paragraphs = [];
  const seen = new Set();
  for (const region of [body, source]) {
    const blocks = region.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
    for (const block of blocks) {
      const text = textOf(block);
      if (!keepParagraph(text, seen)) continue;
      seen.add(text);
      paragraphs.push(text.slice(0, 700));
      if (paragraphs.length === 3) return paragraphs;
    }
  }
  if (paragraphs.length > 0) return paragraphs;
  if (body) return paragraphsFromText(textOf(body));
  if (source.length < 5000) return paragraphsFromText(source);
  return [];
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
        headers: PAGE_HEADERS,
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

function fetchableUrl(pageUrl) {
  try {
    const url = new URL(pageUrl);
    if (url.protocol === "http:") url.protocol = "https:";
    return url.toString();
  } catch {
    return pageUrl;
  }
}

export async function fetchArticleDetails(pageUrl) {
  if (!isSafeHttpUrl(pageUrl)) return null;
  const target = fetchableUrl(pageUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(target, {
      signal: controller.signal,
      headers: PAGE_HEADERS,
      redirect: "follow",
    });
    if (res.status === 200) {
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
