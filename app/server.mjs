import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCatalog, ingestAgeMs, ingestAll } from "./server/ingest.mjs";
import { mixFeed, diversifyWithinLanguage, diversifyPublishers, capPerSource } from "./server/mixer.mjs";
import { isReadableBody, isSafeHttpUrl } from "./server/text.mjs";
import { getViewer, viewerKey } from "./server/viewer.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, "dist");
const port = Number(process.env.PORT || 8787);
const REFRESH_MS = 15 * 60 * 1000;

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
    await ingestAll();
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

    const byLanguage = {};
    for (const lang of languages) byLanguage[lang] = [];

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
        return { item, score };
      })
      .sort((a, b) => b.score - a.score);

    const langs = languages.length ? languages : [...new Set(ranked.map(({ item }) => item.language))];
    for (const lang of langs) {
      const inLang = ranked.filter(({ item }) => item.language === lang);
      const extra = Array.isArray(topicsByLanguage[lang]) ? topicsByLanguage[lang].slice(0, 12) : [];
      const preferred = inLang.flatMap(({ item, score }) => {
        const tags = new Set([item.topic, ...(item.topics || [])]);
        const commonHits = topics.filter((topic) => tags.has(topic));
        const specificHits = extra.filter((topic) => tags.has(topic));
        let tier = 2;
        let topic = commonHits[0] || item.topic;
        if (extra.length > 0 && commonHits.length > 0 && specificHits.length > 0) {
          tier = 0;
          topic = specificHits[0];
        } else if (specificHits.length > 0) {
          tier = 1;
          topic = specificHits[0];
        } else if (extra.length === 0 && (topics.length === 0 || commonHits.length > 0)) {
          tier = 0;
        } else if (commonHits.length === 0) {
          return [];
        }
        return [{ item: { ...item, topic }, score, tier }];
      });
      preferred.sort((a, b) => a.tier - b.tier || b.score - a.score);
      const unique = preferred.map(({ item }) => publicItem(item, []));
      const sourceCount = new Set(unique.map((item) => item.source || "unknown")).size;
      const maxPerSource =
        sourceCount <= 1
          ? unique.length
          : Math.max(6, Math.ceil(unique.length / Math.min(6, sourceCount)));
      byLanguage[lang] = diversifyWithinLanguage(capPerSource(unique, maxPerSource));
    }

    const activeLangs = languages.length ? languages : Object.keys(byLanguage);
    const pool = diversifyPublishers(
      capPerSource(
        mixFeed(byLanguage, activeLangs, POOL_CAP, 0),
        Math.max(8, Math.ceil(POOL_CAP / Math.max(4, activeLangs.length + 1))),
      ),
    );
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

app.get("/api/item/:id", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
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
