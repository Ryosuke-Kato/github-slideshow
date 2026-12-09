import { Capacitor, CapacitorHttp } from "@capacitor/core";
import type { FeedItem } from "../data/content";
import { effectiveTopicsForLanguage, type UserSettings } from "./storage";

const ER_HOST = "https://eventregistry.org";
const ER_PATH = "/api/v1/article/getArticles";

/** Display language → Event Registry ISO-639-3 code. */
export const LANGUAGE_TO_ISO3: Record<string, string> = {
  English: "eng",
  Français: "fra",
  中文: "zho",
  Español: "spa",
  日本語: "jpn",
};

const ISO3_TO_LANGUAGE: Record<string, string> = Object.fromEntries(
  Object.entries(LANGUAGE_TO_ISO3).map(([name, code]) => [code, name]),
);

/** Prefer DMOZ categories when NewsAPI.ai knows them; else keyword search. */
const TOPIC_CATEGORY: Record<string, string> = {
  Politics: "dmoz/Society/Politics",
  Technology: "dmoz/Computers",
  Business: "dmoz/Business",
  Science: "dmoz/Science",
  Health: "dmoz/Health",
  Sports: "dmoz/Sports",
  Culture: "dmoz/Arts",
  Environment: "dmoz/Science/Environment",
};

export type NewsFetchStatus =
  | { kind: "sample" }
  | { kind: "live"; count: number }
  | { kind: "error"; message: string };

interface ErArticle {
  uri?: string;
  title?: string;
  body?: string;
  url?: string;
  lang?: string;
  image?: string;
  dateTime?: string;
  dateTimePub?: string;
  source?: { title?: string; uri?: string };
  categories?: Array<{ label?: string; uri?: string }>;
}

interface ErResponse {
  error?: string;
  articles?: {
    results?: ErArticle[];
    totalResults?: number;
  };
}

function uniqueTopics(settings: UserSettings): string[] {
  const set = new Set<string>(settings.commonTopics);
  for (const lang of settings.languages) {
    for (const t of effectiveTopicsForLanguage(settings, lang)) set.add(t);
  }
  return Array.from(set);
}

function guessTopic(article: ErArticle, fallbackTopics: string[]): string {
  const labels =
    article.categories
      ?.map((c) => c.label ?? c.uri ?? "")
      .join(" ")
      .toLowerCase() ?? "";
  for (const topic of fallbackTopics) {
    if (labels.includes(topic.toLowerCase())) return topic;
  }
  for (const [topic, uri] of Object.entries(TOPIC_CATEGORY)) {
    if (article.categories?.some((c) => c.uri?.includes(uri.split("/").pop() ?? ""))) {
      return topic;
    }
  }
  return fallbackTopics[0] ?? "News";
}

function mapArticle(article: ErArticle, topics: string[]): FeedItem | null {
  const title = article.title?.trim();
  if (!title) return null;
  const langCode = (article.lang ?? "eng").toLowerCase();
  const language = ISO3_TO_LANGUAGE[langCode] ?? langCode;
  const description =
    (article.body ?? "").replace(/\s+/g, " ").trim().slice(0, 220) ||
    "Open the article for the full story.";
  const id = `er-${article.uri ?? title}`;
  return {
    id,
    type: "news",
    title,
    description,
    language,
    topic: guessTopic(article, topics),
    imageUrl:
      article.image ||
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=640&h=360&fit=crop",
    source: article.source?.title ?? "NewsAPI.ai",
    publishedAt: article.dateTimePub || article.dateTime || new Date().toISOString(),
    url: article.url || "#",
  };
}

function buildRequestBody(settings: UserSettings, apiKey: string) {
  const langs = settings.languages
    .map((l) => LANGUAGE_TO_ISO3[l])
    .filter(Boolean)
    .slice(0, 5);
  const topics = uniqueTopics(settings);
  const categories = topics
    .map((t) => TOPIC_CATEGORY[t])
    .filter((v): v is string => Boolean(v));
  const keywordTopics = topics.filter((t) => !TOPIC_CATEGORY[t]);

  const body: Record<string, unknown> = {
    action: "getArticles",
    apiKey,
    resultType: "articles",
    articlesPage: 1,
    articlesCount: 40,
    articlesSortBy: "date",
    articlesSortByAsc: false,
    dataType: ["news"],
    forceMaxDataTimeWindow: 31,
    includeArticleImage: true,
    isDuplicateFilter: "skipDuplicates",
  };

  if (langs.length > 0) body.lang = langs.length === 1 ? langs[0] : langs;

  // Prefer category filters (1 token); blend leftover topics as OR keywords.
  if (categories.length > 0) {
    body.categoryUri = categories.length === 1 ? categories[0] : categories;
    body.categoryOper = "or";
  }
  if (keywordTopics.length > 0 || categories.length === 0) {
    const keywords =
      keywordTopics.length > 0
        ? keywordTopics
        : topics.length > 0
          ? topics
          : ["world news"];
    body.keyword = keywords.length === 1 ? keywords[0] : keywords;
    body.keywordOper = "or";
  }

  return { body, topics };
}

function parseErPayload(raw: unknown, httpStatus?: number): ErResponse {
  if (raw && typeof raw === "object") return raw as ErResponse;
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.startsWith("{")) {
    try {
      return JSON.parse(text) as ErResponse;
    } catch {
      /* fall through */
    }
  }
  if (text) return { error: text };
  return { error: `NewsAPI.ai HTTP ${httpStatus ?? "error"}` };
}

async function postArticles(payload: Record<string, unknown>): Promise<ErResponse> {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.post({
      url: `${ER_HOST}${ER_PATH}`,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      data: payload,
    });
    return parseErPayload(response.data, response.status);
  }

  // Browser: Vite (and Capacitor live-reload) proxy avoids CORS.
  const response = await fetch(`/er-api${ER_PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  const parsed = parseErPayload(text, response.status);
  if (!response.ok && !parsed.error) {
    parsed.error = `NewsAPI.ai HTTP ${response.status}`;
  }
  return parsed;
}

/**
 * Fetch recent articles from NewsAPI.ai (Event Registry).
 * Costs 1 free-plan token when limited to the last ~31 days.
 */
export async function fetchNewsArticles(
  settings: UserSettings,
  apiKey: string,
): Promise<{ items: FeedItem[]; status: NewsFetchStatus }> {
  const key = apiKey.trim();
  if (!key) {
    return { items: [], status: { kind: "sample" } };
  }

  try {
    const { body, topics } = buildRequestBody(settings, key);
    const data = await postArticles(body);
    if (data.error) {
      return { items: [], status: { kind: "error", message: String(data.error) } };
    }
    const results = data.articles?.results ?? [];
    const items = results
      .map((article) => mapArticle(article, topics))
      .filter((item): item is FeedItem => item !== null);
    return { items, status: { kind: "live", count: items.length } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return { items: [], status: { kind: "error", message } };
  }
}
