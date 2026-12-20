import { Capacitor, CapacitorHttp } from "@capacitor/core";
import type { FeedItem } from "../data/content";
import { effectiveTopicsForLanguage, type UserSettings } from "./storage";

const NEWS_HOST = "https://newsapi.org";
const EVERYTHING_PATH = "/v2/everything";
const CACHE_KEY = "currents.newsapiorg.cache.v1";
/** Avoid burning the free 100 req/day quota on every settings nudge. */
const CACHE_TTL_MS = 15 * 60 * 1000;

/** Display language → NewsAPI.org ISO-639-1 (unsupported langs are skipped). */
export const LANGUAGE_TO_ISO1: Record<string, string> = {
  English: "en",
  Français: "fr",
  简体中文: "zh",
  繁體中文: "zh",
  "Simplified Chinese": "zh",
  "Traditional Chinese": "zh",
  中文: "zh",
  Español: "es",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
  Русский: "ru",
  Russian: "ru",
  // NewsAPI.org free/developer language list does not include Japanese, Korean, Turkish, or Vietnamese.
};

export type NewsFetchStatus =
  | { kind: "sample" }
  | { kind: "live"; count: number; cached?: boolean }
  | { kind: "error"; message: string };

interface NewsApiArticle {
  source?: { id?: string | null; name?: string | null };
  title?: string | null;
  description?: string | null;
  content?: string | null;
  url?: string | null;
  urlToImage?: string | null;
  publishedAt?: string | null;
}

interface NewsApiResponse {
  status?: string;
  code?: string;
  message?: string;
  totalResults?: number;
  articles?: NewsApiArticle[];
}

interface CacheEntry {
  signature: string;
  savedAt: number;
  items: FeedItem[];
}

function uniqueTopics(settings: UserSettings): string[] {
  const set = new Set<string>(settings.commonTopics);
  for (const lang of settings.languages) {
    for (const t of effectiveTopicsForLanguage(settings, lang)) set.add(t);
  }
  return Array.from(set);
}

function buildQuery(topics: string[]): string {
  const cleaned = topics
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((t) => (/\s/.test(t) ? `"${t}"` : t));
  if (cleaned.length === 0) return "world OR news";
  // OR keeps one request broad across favorite topics (free-plan efficient).
  return cleaned.join(" OR ").slice(0, 500);
}

function requestSignature(settings: UserSettings, apiKey: string): string {
  const langs = settings.languages
    .map((l) => LANGUAGE_TO_ISO1[l])
    .filter(Boolean)
    .sort()
    .join(",");
  const topics = uniqueTopics(settings).slice().sort().join(",");
  return `${apiKey.slice(0, 8)}|${langs}|${topics}`;
}

function loadCache(signature: string): FeedItem[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (parsed.signature !== signature) return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed.items ?? null;
  } catch {
    return null;
  }
}

function saveCache(signature: string, items: FeedItem[]): void {
  const entry: CacheEntry = { signature, savedAt: Date.now(), items };
  localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
}

function guessTopic(article: NewsApiArticle, topics: string[]): string {
  const hay = `${article.title ?? ""} ${article.description ?? ""}`.toLowerCase();
  for (const topic of topics) {
    if (hay.includes(topic.toLowerCase())) return topic;
  }
  return topics[0] ?? "News";
}

function mapArticle(
  article: NewsApiArticle,
  language: string,
  topics: string[],
): FeedItem | null {
  const title = article.title?.trim();
  if (!title || title === "[Removed]") return null;
  const description =
    (article.description ?? article.content ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220) || "Open the article for the full story.";
  const id = `na-${article.url ?? title}`;
  return {
    id,
    type: "news",
    title,
    description,
    language,
    topic: guessTopic(article, topics),
    imageUrl:
      article.urlToImage ||
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=640&h=360&fit=crop",
    source: article.source?.name ?? "NewsAPI.org",
    publishedAt: article.publishedAt || new Date().toISOString(),
    url: article.url || "#",
  };
}

function parsePayload(raw: unknown, httpStatus?: number): NewsApiResponse {
  if (raw && typeof raw === "object") return raw as NewsApiResponse;
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.startsWith("{")) {
    try {
      return JSON.parse(text) as NewsApiResponse;
    } catch {
      /* fall through */
    }
  }
  if (text) return { status: "error", message: text };
  return { status: "error", message: `NewsAPI.org HTTP ${httpStatus ?? "error"}` };
}

async function getEverything(params: URLSearchParams): Promise<NewsApiResponse> {
  const query = params.toString();
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({
      url: `${NEWS_HOST}${EVERYTHING_PATH}?${query}`,
      headers: { Accept: "application/json" },
    });
    return parsePayload(response.data, response.status);
  }

  // Browser: Vite proxy avoids NewsAPI.org CORS blocks on the free developer plan.
  const response = await fetch(`/newsapi${EVERYTHING_PATH}?${query}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const text = await response.text();
  const parsed = parsePayload(text, response.status);
  if (!response.ok && !parsed.message) {
    parsed.status = "error";
    parsed.message = `NewsAPI.org HTTP ${response.status}`;
  }
  return parsed;
}

async function fetchForLanguage(
  apiKey: string,
  languageCode: string,
  languageName: string,
  topics: string[],
): Promise<FeedItem[]> {
  const params = new URLSearchParams({
    apiKey,
    q: buildQuery(topics),
    language: languageCode,
    sortBy: "publishedAt",
    pageSize: "20",
    page: "1",
    searchIn: "title,description",
  });
  // Free developer plan: last ~30 days; pin a recent window to keep results relevant.
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  params.set("from", from);

  const data = await getEverything(params);
  if (data.status === "error") {
    throw new Error(data.message || data.code || "NewsAPI.org error");
  }
  return (data.articles ?? [])
    .map((article) => mapArticle(article, languageName, topics))
    .filter((item): item is FeedItem => item !== null);
}

/**
 * Fetch recent articles from NewsAPI.org.
 * One request per supported selected language (sequential) to stay within
 * the free developer quota; results are cached ~15 minutes on-device.
 */
export async function fetchNewsArticles(
  settings: UserSettings,
  apiKey: string,
): Promise<{ items: FeedItem[]; status: NewsFetchStatus }> {
  const key = apiKey.trim();
  if (!key) {
    return { items: [], status: { kind: "sample" } };
  }

  const signature = requestSignature(settings, key);
  const cached = loadCache(signature);
  if (cached) {
    return { items: cached, status: { kind: "live", count: cached.length, cached: true } };
  }

  const topics = uniqueTopics(settings);
  const languagePairs = settings.languages
    .map((name) => {
      const code = LANGUAGE_TO_ISO1[name];
      return code ? { name, code } : null;
    })
    .filter((v): v is { name: string; code: string } => v !== null)
    .slice(0, 4);

  if (languagePairs.length === 0) {
    return {
      items: [],
      status: {
        kind: "error",
        message:
          "No NewsAPI.org-supported languages selected (en, fr, zh, es). Japanese is not available on this API.",
      },
    };
  }

  try {
    const collected: FeedItem[] = [];
    const seen = new Set<string>();
    // Sequential calls — free plan is sensitive to bursts; also clearer error attribution.
    for (const { name, code } of languagePairs) {
      const batch = await fetchForLanguage(key, code, name, topics);
      for (const item of batch) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        collected.push(item);
      }
    }
    saveCache(signature, collected);
    return { items: collected, status: { kind: "live", count: collected.length } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return { items: [], status: { kind: "error", message } };
  }
}

export function clearNewsCache(): void {
  localStorage.removeItem(CACHE_KEY);
}
