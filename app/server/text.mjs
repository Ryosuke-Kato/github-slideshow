const TRACKING = /^(utm_|fbclid|gclid|mc_|igshid|at_medium|at_campaign|at_)/i;

const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "by", "from",
  "at", "as", "is", "are", "was", "were", "be", "this", "that", "it", "its", "into",
  "after", "over", "about", "says", "said", "will", "has", "have", "had", "not",
  "le", "la", "les", "des", "une", "un", "et", "de", "du", "en", "pour", "dans",
  "el", "los", "las", "del", "por", "para", "con", "una", "uno",
]);

const TOPIC_HINTS = {
  Politics: ["politic", "election", "government", "parliament", "vote", "ministre", "élection", "政府", "选举", "選挙"],
  Law: ["crime", "court", "justice", "police", "lawsuit", "tribunal", "犯罪", "司法"],
  "Business - Economy": ["business", "market", "economy", "entreprise", "économie", "经济", "経済"],
  Finance: ["finance", "bank", "stock", "invest", "bourse", "金融"],
  "Real Estate": ["real estate", "housing", "property", "immobilier", "不動産", "房产"],
  "International Trade": ["trade", "tariff", "export", "import", "commerce extérieur", "贸易"],
  Startups: ["startup", "venture", "founder", "incubator", "スタートアップ"],
  "Engineering - IT": ["tech", "engineering", "software", "chip", "cyber", "numérique", "科技", "技術", "工程"],
  "Science - Space": ["science", "research", "space", "nasa", "科学", "宇宙"],
  Environment: ["climate", "environment", "carbon", "wildlife", "climat", "气候", "環境"],
  Weather: ["weather", "storm", "forecast", "météo", "天気", "天气"],
  Automotive: ["auto", "car", "vehicle", "ev", "自動車", "汽车"],
  Sports: ["sport", "football", "match", "olympic", "足球", "スポーツ"],
  Entertainment: ["celebrity", "hollywood", "movie", "entertainment", "célébrité", "娱乐"],
  Gaming: ["gaming", "video game", "esport", "ゲーム", "电竞"],
  Health: ["health", "hospital", "vaccine", "disease", "santé", "健康"],
  "Culture - Fashion": ["culture", "fashion", "music", "festival", "mode", "文化", "时尚"],
  Food: ["food", "restaurant", "recipe", "cuisine", "食品", "美食"],
  Travel: ["travel", "tourism", "voyage", "旅行", "旅游"],
  Education: ["education", "school", "university", "étudiant", "教育", "学校"],
  History: ["history", "historical", "heritage", "ancient", "histoire", "历史", "歴史"],
  "Art - Design - Architecture": ["art", "design", "architecture", "museum", "建築", "艺术"],
  "Human Rights": ["human rights", "rights", "freedom", "droits humains", "人权", "人権"],
};

export function decodeEntities(value) {
  return String(value ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&nbsp;/g, " ");
}

export function cleanHeadline(raw) {
  let title = decodeEntities(raw).replace(/<[^>]+>/g, " ");
  title = title.replace(/\s+/g, " ").trim();
  title = title.replace(/\s+[|\-–—]\s+[^|\-–—]{2,40}$/u, "");
  title = title.replace(/^\s*\[[^\]]{1,24}\]\s*/u, "");
  return title.trim();
}

export function canonicalUrl(raw) {
  try {
    const url = new URL(String(raw));
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING.test(key)) url.searchParams.delete(key);
    }
    url.hostname = url.hostname.toLowerCase();
    if (url.pathname !== "/" && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.slice(0, -1);
    }
    return url.toString();
  } catch {
    return "";
  }
}

export function isSafeHttpUrl(raw) {
  try {
    const url = new URL(String(raw));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const ISO_TO_LANG = {
  en: "English",
  fr: "Français",
  zh: "中文",
  es: "Español",
  ja: "日本語",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  cmn: "中文",
};

export function languageFromCode(code) {
  const base = String(code || "").toLowerCase().split("-")[0];
  return ISO_TO_LANG[base] || "";
}

export function detectLanguage(text, fallbackLang) {
  const sample = String(text || "");
  // Arabic / Persian / Urdu script is never one of Currents' learning languages.
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(sample)) {
    return "ar";
  }
  if (/[\u3040-\u30ff]/.test(sample)) return "ja";
  if (/[\u4e00-\u9fff]/.test(sample) && !/[\u3040-\u30ff]/.test(sample)) return "zh";
  if (/[\u0400-\u04FF]/.test(sample)) return "ru";
  if (/[\u0E00-\u0E7F]/.test(sample)) return "th";
  if (/[\u0900-\u097F]/.test(sample)) return "hi";
  if (/[\uAC00-\uD7AF]/.test(sample)) return "ko";
  return fallbackLang;
}

const FRANC_TO_LANG = {
  eng: "en",
  fra: "fr",
  spa: "es",
  deu: "de",
  ita: "it",
  por: "pt",
  cmn: "zh",
  jpn: "ja",
  arb: "ar",
  ara: "ar",
};

/**
 * Returns true when title/description text matches the channel/feed language code.
 * Drops Arabic and other unsupported scripts, and uses franc for Latin languages.
 */
export function matchesExpectedLanguage(text, expectedLang, francGuess) {
  const sample = String(text || "").trim();
  if (!sample) return false;
  const expected = String(expectedLang || "").toLowerCase().split("-")[0];
  const resolved = resolveLanguageCode(sample, francGuess);
  if (!resolved) return false;
  return resolved === expected;
}

/**
 * Detect a Currents-supported ISO language code from text, or "" when unsupported
 * (Arabic, etc.). Prefer clear script signals, then franc, then optional fallback.
 */
export function resolveLanguageCode(text, francGuess, fallbackLang = "") {
  const sample = String(text || "").trim();
  if (!sample) return "";
  const script = detectLanguage(sample, "");
  if (script === "ar" || script === "ru" || script === "th" || script === "hi" || script === "ko") {
    return "";
  }
  if (script === "ja" || script === "zh") return script;

  const guess = francGuess && francGuess !== "und" ? FRANC_TO_LANG[francGuess] || "" : "";
  if (guess === "ar") return "";
  if (["en", "fr", "es", "de", "it", "pt", "zh", "ja"].includes(guess)) return guess;

  const fallback = String(fallbackLang || "").toLowerCase().split("-")[0];
  if (["en", "fr", "es", "de", "it", "pt", "zh", "ja"].includes(fallback)) {
    // Only trust Latin fallbacks when the text is mostly Latin letters.
    if (["zh", "ja"].includes(fallback)) return "";
    const letters = sample.replace(/[^\p{L}]/gu, "");
    if (letters.length >= 8) {
      const latin = (letters.match(/\p{Script=Latin}/gu) || []).length;
      if (latin / letters.length < 0.7) return "";
    }
    return fallback;
  }
  return "";
}

export function languageNameFromCode(code) {
  return languageFromCode(code) || "";
}

function hintHit(hay, hint) {
  const needle = hint.toLowerCase();
  const latin = /^[\p{L}\p{N}]+$/u.test(needle) && !/[\u4e00-\u9fff\u3040-\u30ff]/.test(needle);
  if (latin && needle.length <= 5) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, "u").test(hay);
  }
  return hay.includes(needle);
}

export function classifyTopics(title, lead, categories, defaultTopic) {
  const hay = `${title} ${lead} ${(categories || []).join(" ")}`.toLowerCase();
  const hits = [];
  for (const [topic, hints] of Object.entries(TOPIC_HINTS)) {
    if (hints.some((hint) => hintHit(hay, hint))) hits.push(topic);
  }
  // A section feed's own topic stays primary. A stray hint should not relabel a politics wire story.
  if (defaultTopic && !hits.includes(defaultTopic)) hits.unshift(defaultTopic);
  else if (defaultTopic) {
    hits.splice(hits.indexOf(defaultTopic), 1);
    hits.unshift(defaultTopic);
  }
  return hits.length ? hits.slice(0, 3) : [defaultTopic || "Politics"];
}

function tokenize(text) {
  const raw = String(text || "");
  if (/[\u4e00-\u9fff]/.test(raw)) {
    const chars = raw.replace(/[^\u4e00-\u9fff]+/g, "");
    const grams = [];
    for (let i = 0; i < chars.length - 1; i += 1) grams.push(chars.slice(i, i + 2));
    return grams;
  }
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

/** KeyBERT-style ranking without a second model when embeddings are unavailable:
 *  score candidate phrases by how often they recur and how early they appear.
 *  The embedding path in keywords.mjs replaces this when the model is loaded. */
export function extractKeywordsFallback(title, lead) {
  const tokens = tokenize(`${title} ${lead}`);
  const scores = new Map();
  tokens.forEach((token, index) => {
    const prev = scores.get(token) || 0;
    scores.set(token, prev + 1 + (index < 8 ? 0.4 : 0));
  });
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word]) => word);
}

export function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
