const TRACKING = /^(utm_|fbclid|gclid|mc_|igshid|at_medium|at_campaign|at_)/i;

const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "by", "from",
  "at", "as", "is", "are", "was", "were", "be", "this", "that", "it", "its", "into",
  "after", "over", "about", "says", "said", "will", "has", "have", "had", "not",
  "le", "la", "les", "des", "une", "un", "et", "de", "du", "en", "pour", "dans",
  "el", "los", "las", "del", "por", "para", "con", "una", "uno",
]);

const TOPIC_HINTS = {
  Politics: ["politic", "election", "government", "parliament", "vote", "ministre", "élection", "政府", "选举", "選挙", "정치", "политика", "siyaset", "chính trị", "政治"],
  Law: ["crime", "court", "justice", "police", "lawsuit", "tribunal", "犯罪", "司法", "법원", "суд", "hukuk", "pháp luật", "法律"],
  Business: ["business", "company", "corporate", "entreprise", "empresa", "企業", "公司", "기업", "бизнес", "işletme", "doanh nghiệp"],
  Economy: ["economy", "economic", "gdp", "économie", "economía", "经济", "経済", "景気", "物価", "日銀", "円安", "경제", "экономика", "ekonomi", "kinh tế"],
  Finance: ["finance", "bank", "stock", "invest", "investment", "bourse", "金融", "금융", "финанс", "borsa", "tài chính"],
  "Real Estate": ["real estate", "housing", "property", "immobilier", "不動産", "房产", "부동산", "immobiliare", "bất động sản", "emlak"],
  "International Trade": ["trade", "tariff", "export", "import", "exports", "imports", "commerce extérieur", "commerce international", "comercio exterior", "comercio internacional", "exportación", "exportaciones", "importación", "importaciones", "commercio estero", "esportazioni", "importazioni", "comércio exterior", "exportação", "exportações", "importação", "importações", "贸易", "貿易", "무역", "ticaret", "ihracat", "ithalat", "thương mại"],
  Startups: ["startup", "venture", "founder", "incubator", "スタートアップ", "스타트업", "стартап", "girişim"],
  "Engineering - IT": ["tech", "engineering", "software", "chip", "cyber", "numérique", "科技", "技術", "工程", "기술", "yazılım", "công nghệ"],
  Science: ["science", "research", "laboratory", "physics", "biology", "科学", "과학", "наука", "bilim", "khoa học"],
  Space: ["space", "nasa", "astronaut", "orbit", "rocket", "satellite", "宇宙", "航天", "太空", "우주", "космос", "espace", "espacial", "espacio exterior", "spazio", "uzay", "vũ trụ", "thiên văn", "thiên hà", "phi hành gia", "sao băng", "jaxa"],
  Environment: ["climate", "environment", "carbon", "wildlife", "climat", "气候", "環境", "환경", "çevre", "môi trường", "ecologia"],
  Weather: ["weather", "storm", "forecast", "météo", "天気", "天气", "날씨", "havadurumu", "thời tiết", "погод"],
  Automotive: ["auto", "car", "vehicle", "ev", "自動車", "汽车", "汽車", "자동차", "otomobil", "xe hơi", "автомобил"],
  Sports: ["sport", "football", "match", "olympic", "足球", "スポーツ", "스포츠", "спорт", "spor", "thể thao", "calcio"],
  Entertainment: ["celebrity", "hollywood", "movie", "entertainment", "célébrité", "娱乐", "연예", "eğlence", "giải trí", "шоу-бизнес"],
  Gaming: ["gaming", "video game", "esport", "ゲーム", "电竞", "게임", "oyun", "trò chơi", "игра"],
  Health: ["health", "hospital", "vaccine", "disease", "santé", "健康", "건강", "здоров", "sağlık", "sức khỏe"],
  Culture: ["culture", "music", "festival", "heritage", "文化", "문화", "культура", "kültür", "văn hóa"],
  Fashion: ["fashion", "runway", "couture", "mode", "时尚", "ファッション", "패션", "moda", "thời trang", "мода", "时装"],
  Food: ["food", "restaurant", "recipe", "cuisine", "食品", "美食", "음식", "еда", "yemek", "ẩm thực"],
  Travel: ["travel", "tourism", "voyage", "旅行", "旅游", "여행", "туризм", "seyahat", "du lịch", "viaggio"],
  Education: ["education", "school", "university", "étudiant", "教育", "学校", "교육", "eğitim", "giáo dục", "образован"],
  History: ["history", "historical", "heritage", "ancient", "histoire", "历史", "歴史", "역사", "история", "tarih", "lịch sử"],
  Art: ["art", "museum", "gallery", "painting", "艺术", "芸術", "미술", "искусств", "sanat", "nghệ thuật"],
  Design: ["design", "designer", "ux", "graphic design", "interior design", "设计", "デザイン", "디자인", "diseño", "dizayn", "thiết kế", "дизайн", "設計"],
  Architecture: ["architecture", "architect", "building design", "建築", "建筑", "건축", "arquitectura", "architettura", "mimarlık", "kiến trúc", "архитектур"],
  "Human Rights": ["human rights", "rights", "freedom", "droits humains", "人权", "人権", "인권", "права человека", "insan hakları", "nhân quyền"],
};

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  bull: "•",
};

export function decodeEntities(value) {
  return String(value ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, code) => {
      const value = Number(code);
      return Number.isFinite(value) ? String.fromCodePoint(value) : "";
    })
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

const CHALLENGE_MARKERS = [
  "火山引擎",
  "正在进行安全检测",
  "为保障您的访问安全",
  "__waf_verification_challenge",
  "Just a moment...",
  "cf-browser-verification",
  "challenge-platform",
];

export function isChallengeText(value) {
  const text = String(value || "");
  return CHALLENGE_MARKERS.some((marker) => text.includes(marker)) || (text.includes("请耐心等待") && text.includes("安全检测"));
}

export function isReadableBody(text) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (isChallengeText(value)) return false;
  if (value.length < 24) return false;
  if (/\uFFFD/.test(value)) return false;
  if (/&#x?[0-9a-f]+;/i.test(value)) return false;
  if (/https?:\/\/\S+\.(?:jpg|jpeg|png|gif|webp|svg)(?:\?\S*)?/i.test(value) && value.length < 80) {
    return false;
  }
  const letters = value.match(/\p{L}/gu) || [];
  if (letters.length < 16) return false;
  if (letters.length / value.length < 0.45) return false;
  const cjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(value);
  if (!cjk && !/\s/.test(value) && value.length > 32) return false;
  if (/^[A-Za-z0-9+/=_-]{32,}$/.test(value)) return false;
  return true;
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
    let url = new URL(String(raw));
    if (url.hostname === "go.rss.sina.com.cn") {
      const inner = url.searchParams.get("url");
      if (inner) url = new URL(inner);
    }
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
  zh: "简体中文",
  "zh-cn": "简体中文",
  "zh-hans": "简体中文",
  "zh-tw": "繁體中文",
  "zh-hk": "繁體中文",
  "zh-hant": "繁體中文",
  es: "Español",
  ja: "日本語",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  tr: "Türkçe",
  vi: "Tiếng Việt",
  ru: "Русский",
  ko: "한국어",
  cmn: "简体中文",
};

const SUPPORTED_LANGS = new Set([
  "en", "fr", "es", "de", "it", "pt", "zh", "zh-cn", "zh-tw", "ja", "tr", "vi", "ru", "ko",
]);

/** Traditional-leaning Han characters often absent from Simplified text. */
const TRAD_MARKERS = /[國語臺灣門東車來時長馬魚鳥龍麼為這說過還會開關風發經條見從對體個們時後與無點實發現進應當於並從後裡麼]/u;
/** Simplified-leaning Han characters often absent from Traditional text. */
const SIMP_MARKERS = /[国语台湾门东车来时长马鱼鸟龙么为这说过还会开关风发经条见从对体个们时后与无点实发现进应当于并后里]/u;

export function languageFromCode(code) {
  const raw = String(code || "").toLowerCase();
  if (ISO_TO_LANG[raw]) return ISO_TO_LANG[raw];
  const base = raw.split("-")[0];
  return ISO_TO_LANG[base] || "";
}

export function detectLanguage(text, fallbackLang) {
  const sample = String(text || "");
  // Arabic / Persian / Urdu script is never one of Currents' learning languages.
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(sample)) {
    return "ar";
  }
  if (/[\u3040-\u30ff]/.test(sample)) return "ja";
  if (/[\uAC00-\uD7AF]/.test(sample)) return "ko";
  if (/[\u0400-\u04FF]/.test(sample)) return "ru";
  if (/[\u4e00-\u9fff]/.test(sample) && !/[\u3040-\u30ff]/.test(sample)) {
    const trad = (sample.match(TRAD_MARKERS) || []).length;
    const simp = (sample.match(SIMP_MARKERS) || []).length;
    if (trad > simp + 1) return "zh-tw";
    if (simp > trad + 1) return "zh-cn";
    return "zh";
  }
  if (/[\u0E00-\u0E7F]/.test(sample)) return "th";
  if (/[\u0900-\u097F]/.test(sample)) return "hi";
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
  tur: "tr",
  vie: "vi",
  rus: "ru",
  kor: "ko",
};

/**
 * Returns true when title/description text matches the channel/feed language code.
 * Drops Arabic and other unsupported scripts, and uses franc for Latin languages.
 */
export function matchesExpectedLanguage(text, expectedLang, francGuess) {
  const sample = String(text || "").trim();
  if (!sample) return false;
  const expected = String(expectedLang || "").toLowerCase().split("-")[0];
  // Kanji-only Japanese headlines have no kana, so script detection alone reads them as Chinese.
  // Traditional Chinese still has to stay out of Japanese feeds.
  if (expected === "ja" && /[\u4e00-\u9fff\u3040-\u30ff]/.test(sample) && !/[\uAC00-\uD7AF\u0400-\u04FF]/.test(sample)) {
    if (!/[\u3040-\u30ff]/.test(sample) && detectLanguage(sample, "") === "zh-tw") return false;
    if (
      !/[\u3040-\u30ff]/.test(sample) &&
      /[們這說會國語臺灣與無點實發現進應當於裡麼為開關風發經條見從對體個時後過還愛節點]/.test(sample) &&
      !/[円駅県込峠畑働々「」『』]/.test(sample)
    ) {
      return false;
    }
    return true;
  }
  // Pass the feed language so short Latin headlines still match when franc is unsure.
  const resolved = resolveLanguageCode(sample, francGuess, expectedLang);
  if (!resolved) return false;
  const resolvedBase = resolved.split("-")[0];
  return resolvedBase === expected || resolved === String(expectedLang || "").toLowerCase();
}

/**
 * Detect a Currents-supported ISO language code from text, or "" when unsupported
 * (Arabic, etc.). Prefer clear script signals, then franc, then optional fallback.
 */
export function resolveLanguageCode(text, francGuess, fallbackLang = "") {
  const sample = String(text || "").trim();
  if (!sample) return "";
  const script = detectLanguage(sample, "");
  if (script === "ar" || script === "th" || script === "hi") {
    return "";
  }
  if (script === "ja" || script === "ru" || script === "ko") return script;
  if (script === "zh" || script === "zh-cn" || script === "zh-tw") return script;

  const guess = francGuess && francGuess !== "und" ? FRANC_TO_LANG[francGuess] || "" : "";
  if (guess === "ar") return "";
  if (["en", "fr", "es", "de", "it", "pt", "zh", "ja", "tr", "vi", "ru", "ko"].includes(guess)) {
    return guess;
  }

  const fallbackRaw = String(fallbackLang || "").toLowerCase();
  const fallback = fallbackRaw.split("-")[0];
  if (SUPPORTED_LANGS.has(fallbackRaw) || SUPPORTED_LANGS.has(fallback)) {
    if (["zh", "ja", "ru", "ko"].includes(fallback)) {
      // Script languages need matching script; Latin fallbacks need Latin text.
      if (fallback === "zh" && /[\u4e00-\u9fff]/.test(sample)) {
        return fallbackRaw.startsWith("zh-tw") || fallbackRaw === "zh-hant" ? "zh-tw" : "zh-cn";
      }
      if (fallback === "ja" && (/[\u3040-\u30ff]/.test(sample) || /[\u4e00-\u9fff]/.test(sample))) return "ja";
      if (fallback === "ru" && /[\u0400-\u04FF]/.test(sample)) return "ru";
      if (fallback === "ko" && /[\uAC00-\uD7AF]/.test(sample)) return "ko";
      return "";
    }
    const letters = sample.replace(/[^\p{L}]/gu, "");
    if (letters.length >= 8) {
      const latin = (letters.match(/\p{Script=Latin}/gu) || []).length;
      if (latin / letters.length < 0.7) return "";
    }
    return fallbackRaw.includes("-") ? fallbackRaw : fallback;
  }
  return "";
}

export function languageNameFromCode(code) {
  return languageFromCode(code) || "";
}

function hintHit(hay, hint) {
  const needle = hint.toLowerCase();
  const latin = /^[\p{L}\p{N}]+$/u.test(needle) && !/[\u4e00-\u9fff\u3040-\u30ff\uAC00-\uD7AF\u0400-\u04FF]/.test(needle);
  if (latin && (needle.length <= 5 || ["import", "export", "imports", "exports", "invest", "tariff", "esport"].includes(needle))) {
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
  if (/[\uAC00-\uD7AF]/.test(raw)) {
    return raw
      .replace(/[^\uAC00-\uD7AF]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 1);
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
