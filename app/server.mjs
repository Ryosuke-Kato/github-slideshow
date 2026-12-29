import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCatalog, ingestAgeMs, ingestAll } from "./server/ingest.mjs";
import { rankFeedPool } from "./server/mixer.mjs";
import { isReadableBody, isSafeHttpUrl } from "./server/text.mjs";
import { getViewer, viewerKey } from "./server/viewer.mjs";
import { ARTICLE_FRAME_CSP, fetchArticleHtml, findArticleUrl } from "./server/articleView.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, "dist");
const port = Number(process.env.PORT || 8787);
const REFRESH_MS = 15 * 60 * 1000;
const EMPTY_RETRY_MS = 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const rateHits = new Map();
const articleCache = new Map();
const ARTICLE_CACHE_MS = 10 * 60 * 1000;
const ARTICLE_CACHE_MAX = 40;

function clientKey(req) {
  return String(req.socket?.remoteAddress || "unknown");
}

function allowRequest(req, bucket, limit) {
  const key = `${bucket}:${clientKey(req)}`;
  const now = Date.now();
  const recent = (rateHits.get(key) || []).filter((stamp) => now - stamp < RATE_WINDOW_MS);
  if (recent.length >= limit) {
    rateHits.set(key, recent);
    return false;
  }
  recent.push(now);
  rateHits.set(key, recent);
  if (rateHits.size > 2000) {
    const oldest = rateHits.keys().next().value;
    rateHits.delete(oldest);
  }
  return true;
}

function readArticleCache(id) {
  const cached = articleCache.get(id);
  if (!cached) return null;
  if (Date.now() - cached.at > ARTICLE_CACHE_MS) {
    articleCache.delete(id);
    return null;
  }
  return cached.page;
}

function writeArticleCache(id, page) {
  articleCache.delete(id);
  articleCache.set(id, { page, at: Date.now() });
  while (articleCache.size > ARTICLE_CACHE_MAX) {
    const oldest = articleCache.keys().next().value;
    articleCache.delete(oldest);
  }
}

const app = express();
app.use(express.json({ limit: "32kb" }));

const feedback = new Map();
const MAX_FEEDBACK_USERS = 200;
const MAX_IDS_PER_SET = 200;
const MAX_SCORE_ENTRIES = 100;
const MAX_ID_LEN = 128;

function sanitizeId(value, max = MAX_ID_LEN) {
  return String(value || "")
    .trim()
    .slice(0, max);
}

function trimSet(set, max) {
  while (set.size > max) {
    const oldest = set.values().next().value;
    set.delete(oldest);
  }
}

function trimMap(map, max) {
  while (map.size > max) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}

function touchUser(key, state) {
  // Re-insert so Map iteration order acts as a simple LRU.
  feedback.delete(key);
  feedback.set(key, state);
  while (feedback.size > MAX_FEEDBACK_USERS) {
    const oldest = feedback.keys().next().value;
    feedback.delete(oldest);
  }
}

function userState(key) {
  const existing = feedback.get(key);
  if (existing) {
    touchUser(key, existing);
    return existing;
  }
  const created = {
    disliked: new Set(),
    read: new Set(),
    likedTopics: new Map(),
    keywordScore: new Map(),
  };
  touchUser(key, created);
  return created;
}

function emptyState() {
  return {
    disliked: new Set(),
    read: new Set(),
    likedTopics: new Map(),
    keywordScore: new Map(),
  };
}

/**
 * Refresh on schedule only. An empty catalog after a crawl must not trigger
 * another full ingest on every request (resource exhaustion).
 */
async function ensureCatalog() {
  const catalog = getCatalog();
  // Serve the current catalog immediately. A stale refresh must not stall
  // Read paging: a full crawl takes longer than the client feed timeout.
  if (catalog.length === 0) {
    // An empty crawl must cool down. Otherwise every feed request starts
    // another full ingest and enrichment pass.
    if (ingestAgeMs() > EMPTY_RETRY_MS) await ingestAll();
    return getCatalog();
  }
  if (ingestAgeMs() > REFRESH_MS) {
    void ingestAll();
  }
  return catalog;
}

app.get("/api/health", (_req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ ok: true, articles: getCatalog().length });
});

app.post("/api/feed", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (!allowRequest(req, "feed", 60)) {
    res.status(429).json({ error: "too many requests" });
    return;
  }
  try {
    const identity = await getViewer(req);
    const key = viewerKey(identity);
    // Personalize only for a verified viewer; never from body.userId.
    const state = key ? userState(key) : emptyState();

    const languages = Array.isArray(req.body?.languages) ? req.body.languages.slice(0, 8) : [];
    const topics = Array.isArray(req.body?.topics) ? req.body.topics.slice(0, 12) : [];
    const topicsByLanguage =
      req.body?.topicsByLanguage && typeof req.body.topicsByLanguage === "object"
        ? req.body.topicsByLanguage
        : {};
    const pageSize = Math.min(40, Math.max(1, Number(req.body?.pageSize) || 20));
    const page = Math.max(0, Math.min(50, Number(req.body?.page) || 0));
    const excludeIds = new Set(
      Array.isArray(req.body?.excludeIds)
        ? req.body.excludeIds.map((id) => sanitizeId(id)).filter(Boolean).slice(0, 400)
        : [],
    );
    const catalog = await ensureCatalog();
    const POOL_CAP = 400;

    const ranked = catalog
      .filter((item) => languages.length === 0 || languages.includes(item.language))
      .filter(
        (item) =>
          !state.disliked.has(item.id) && !state.read.has(item.id) && !excludeIds.has(item.id),
      )
      .map((item) => {
        let score = Date.parse(item.publishedAt) || 0;
        score += (state.likedTopics.get(item.topic) || 0) * 3_600_000;
        for (const keyword of item.keywords || []) {
          score += (state.keywordScore.get(keyword) || 0) * 60_000;
        }
        return { item: publicItem(item, []), score };
      })
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);

    const pool = rankFeedPool(ranked, languages, topics, topicsByLanguage, POOL_CAP);
    // excludeIds already removes cards the client is showing. Combining that
    // with page * pageSize would skip the next unseen slice of the pool.
    const start = excludeIds.size > 0 ? 0 : page * pageSize;
    const items = pool.slice(start, start + pageSize);
    res.json({
      items,
      total: pool.length,
      page,
      pageSize,
      hasMore: start + pageSize < pool.length,
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "feed failed" });
  }
});

const SPEAK_LANGS = new Set(["en", "fr", "zh-CN", "zh-TW", "es", "ja", "de", "it", "pt", "tr", "vi", "ru", "ko"]);

app.get("/api/speak", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (!allowRequest(req, "speak", 40)) {
    res.status(429).type("text/plain").send("Too many requests");
    return;
  }
  const lang = String(req.query.lang || "");
  const text = String(req.query.q || "").trim().slice(0, 180);
  if (!text || !SPEAK_LANGS.has(lang)) {
    res.status(400).type("text/plain").send("Speech unavailable");
    return;
  }
  const upstream = new URL("https://translate.google.com/translate_tts");
  upstream.searchParams.set("ie", "UTF-8");
  upstream.searchParams.set("client", "tw-ob");
  upstream.searchParams.set("tl", lang);
  upstream.searchParams.set("q", text);
  try {
    const response = await fetch(upstream, {
      headers: {
        Accept: "audio/mpeg",
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
        Referer: "https://translate.google.com/",
      },
      redirect: "follow",
    });
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !type.includes("audio")) {
      res.status(502).type("text/plain").send("Speech unavailable");
      return;
    }
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.length || audio.length > 400_000) {
      res.status(502).type("text/plain").send("Speech unavailable");
      return;
    }
    res.type("audio/mpeg").send(audio);
  } catch {
    res.status(502).type("text/plain").send("Speech unavailable");
  }
});

app.get("/api/article-view/:id", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (!allowRequest(req, "article", 30)) {
    res.status(429).type("text/plain").send("Too many requests");
    return;
  }
  const id = sanitizeId(req.params.id);
  const pageUrl = findArticleUrl(id, getCatalog());
  if (!pageUrl) {
    res.status(404).type("text/plain").send("Article unavailable");
    return;
  }
  const page = readArticleCache(id) || (await fetchArticleHtml(pageUrl));
  if (!page) {
    res.status(502).type("text/plain").send("Publisher page unavailable");
    return;
  }
  writeArticleCache(id, page);
  res.setHeader("Content-Security-Policy", ARTICLE_FRAME_CSP);
  res.type("html").send(page.html);
});

app.get("/api/item/:id", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (!allowRequest(req, "item", 60)) {
    res.status(429).json({ error: "too many requests" });
    return;
  }
  const catalog = await ensureCatalog();
  const item = catalog.find((entry) => entry.id === req.params.id);
  if (!item || !isSafeHttpUrl(item.url)) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json({ item: publicItem(item, []) });
});

app.post("/api/feedback", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const identity = await getViewer(req);
  const key = viewerKey(identity);
  if (!key) {
    res.status(401).json({ error: "unauthorized", reason: identity?.reason || "missing_viewer" });
    return;
  }

  const type = String(req.body?.type || "");
  const itemId = sanitizeId(req.body?.itemId);
  if (!itemId || !["save", "like", "click", "dislike", "read"].includes(type)) {
    res.status(400).json({ error: "invalid feedback" });
    return;
  }
  const state = userState(key);
  const item = getCatalog().find((entry) => entry.id === itemId);
  if (type === "dislike") {
    state.disliked.add(itemId);
    trimSet(state.disliked, MAX_IDS_PER_SET);
  }
  if (type === "read" || type === "click") {
    state.read.add(itemId);
    trimSet(state.read, MAX_IDS_PER_SET);
  }
  if ((type === "like" || type === "save" || type === "click") && item) {
    const weight = type === "save" ? 3 : type === "like" ? 2 : 1;
    state.likedTopics.set(item.topic, (state.likedTopics.get(item.topic) || 0) + weight);
    trimMap(state.likedTopics, MAX_SCORE_ENTRIES);
    for (const keyword of (item.keywords || []).slice(0, 12)) {
      const kw = sanitizeId(keyword, 64);
      if (!kw) continue;
      state.keywordScore.set(kw, (state.keywordScore.get(kw) || 0) + weight);
    }
    trimMap(state.keywordScore, MAX_SCORE_ENTRIES);
  }
  res.json({ ok: true });
});

function publicItem(item, selectedTopics) {
  const topic =
    selectedTopics.find((candidate) => (item.topics || []).includes(candidate) || item.topic === candidate) ||
    item.topic;
  return {
    id: item.id,
    type: "news",
    title: item.title,
    description: "",
    language: item.language,
    topic,
    keywords: item.keywords || [],
    imageUrl: item.imageUrl || "/sample-article.svg",
    source: item.source,
    author: item.author || "",
    publishedAt: item.publishedAt,
    url: item.url,
    paragraphs: (item.paragraphs || []).filter((paragraph) => isReadableBody(paragraph)),
  };
}

app.use(express.static(dist));
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Currents listening on http://127.0.0.1:${port}`);
  void ingestAll();
});
