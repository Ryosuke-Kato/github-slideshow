import {
  canonicalizeLanguage,
  canonicalizeTopics,
  DEFAULT_LANGUAGES,
  DEFAULT_TOPICS,
} from "../data/content";

export type Reaction = "like" | "dislike" | "none";

export interface UserSettings {
  languages: string[];
  /** Topics applied to every selected language. */
  commonTopics: string[];
  /** Extra topics scoped to one language (never overlapping commonTopics). */
  topicsByLanguage: Record<string, string[]>;
  /** Language whose per-language topics panel is open. */
  focusedLanguage: string | null;
  /** Native language used for the learning translator. */
  firstLanguage: string;
  customLanguages: string[];
  customTopics: string[];
}

export interface UserReactions {
  [itemId: string]: {
    reaction: Reaction;
    saved: boolean;
  };
}

const SETTINGS_KEY = "currents.settings.v2";
const LEGACY_SETTINGS_KEY = "currents.settings.v1";
const REACTIONS_KEY = "currents.reactions.v1";
const NEWS_API_KEY = "currents.newsapiorg.key.v1";
const LEGACY_NEWS_API_KEY = "currents.newsapi.key.v1";

export const defaultSettings = (): UserSettings => ({
  languages: ["English", "Français", "Simplified Chinese"],
  commonTopics: ["Politics", "Engineering - IT"],
  topicsByLanguage: {},
  focusedLanguage: "English",
  firstLanguage: "English",
  customLanguages: [],
  customTopics: [],
});

function stripCommonFromLanguageMap(
  topicsByLanguage: Record<string, string[]>,
  commonTopics: string[],
): Record<string, string[]> {
  const common = new Set(commonTopics);
  const next: Record<string, string[]> = {};
  for (const [lang, topics] of Object.entries(topicsByLanguage)) {
    const filtered = canonicalizeTopics(topics).filter((t) => !common.has(t));
    if (filtered.length > 0) next[lang] = filtered;
  }
  return next;
}

function normalizeSettings(raw: Partial<UserSettings> & { topics?: string[] }): UserSettings {
  const defaults = defaultSettings();
  let languages = [...new Set((raw.languages ?? defaults.languages).map(canonicalizeLanguage))];
  const commonTopics = canonicalizeTopics(
    raw.commonTopics ??
      raw.topics ?? // migrate v1 flat topics → common
      defaults.commonTopics,
  );
  const migratedTopicsByLanguage: Record<string, string[]> = {};
  for (const [lang, topics] of Object.entries(raw.topicsByLanguage ?? {})) {
    const nextLang = canonicalizeLanguage(lang);
    migratedTopicsByLanguage[nextLang] = [
      ...(migratedTopicsByLanguage[nextLang] ?? []),
      ...topics,
    ];
  }
  const topicsByLanguage = stripCommonFromLanguageMap(migratedTopicsByLanguage, commonTopics);
  let focusedLanguage = raw.focusedLanguage
    ? canonicalizeLanguage(raw.focusedLanguage)
    : languages[0] ?? null;
  if (focusedLanguage && !languages.includes(focusedLanguage)) {
    focusedLanguage = languages[0] ?? null;
  }
  const allowed = new Set([...DEFAULT_LANGUAGES, ...(raw.customLanguages ?? []).map(canonicalizeLanguage)]);
  let firstLanguage = raw.firstLanguage
    ? canonicalizeLanguage(raw.firstLanguage)
    : defaults.firstLanguage;
  if (!allowed.has(firstLanguage)) firstLanguage = defaults.firstLanguage;
  // Leftmost selected language is first language (UI + translator).
  if (languages.length > 0) {
    if (languages.includes(firstLanguage) && languages[0] !== firstLanguage) {
      languages = [firstLanguage, ...languages.filter((lang) => lang !== firstLanguage)];
    } else {
      firstLanguage = languages[0];
    }
  }
  return {
    languages,
    commonTopics,
    topicsByLanguage,
    focusedLanguage,
    firstLanguage,
    customLanguages: raw.customLanguages ?? [],
    // Custom free-text topics are no longer supported.
    customTopics: [],
  };
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return normalizeSettings(JSON.parse(raw) as Partial<UserSettings> & { topics?: string[] });
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadReactions(): UserReactions {
  try {
    const raw = localStorage.getItem(REACTIONS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as UserReactions;
  } catch {
    return {};
  }
}

export function saveReactions(reactions: UserReactions): void {
  localStorage.setItem(REACTIONS_KEY, JSON.stringify(reactions));
}

/** NewsAPI.org key stays on-device (not committed). Empty → sample corpus. */
export function loadNewsApiKey(): string {
  try {
    return (
      localStorage.getItem(NEWS_API_KEY)?.trim() ||
      localStorage.getItem(LEGACY_NEWS_API_KEY)?.trim() ||
      ""
    );
  } catch {
    return "";
  }
}

export function saveNewsApiKey(apiKey: string): void {
  const trimmed = apiKey.trim();
  if (!trimmed) localStorage.removeItem(NEWS_API_KEY);
  else localStorage.setItem(NEWS_API_KEY, trimmed);
}

export function allLanguageOptions(settings: UserSettings): string[] {
  return Array.from(new Set([...DEFAULT_LANGUAGES, ...settings.customLanguages]));
}

export function allTopicOptions(_settings?: UserSettings): string[] {
  return [...DEFAULT_TOPICS];
}

/** Topics that apply to a language: common ∪ language-specific. */
export function effectiveTopicsForLanguage(
  settings: UserSettings,
  language: string,
): string[] {
  const specific = settings.topicsByLanguage[language] ?? [];
  return Array.from(new Set([...settings.commonTopics, ...specific]));
}

/** Topic chips available for a language panel (common topics removed). */
export function languageTopicOptions(settings: UserSettings): string[] {
  const common = new Set(settings.commonTopics);
  return allTopicOptions(settings).filter((t) => !common.has(t));
}

export { stripCommonFromLanguageMap };
